import { z, type ZodType } from 'zod';

import {
  atualizarDadosLojaEntradaSchema,
  atualizarFaixasAceiteEntradaSchema,
  atualizarHorariosLojaEntradaSchema,
  atualizarPrazoAceiteEntradaSchema,
  atualizarRegrasPedidoEntradaSchema,
  type Coordenadas,
  type LojaPainel,
} from '@/contratos';
import {
  atualizarDadosLoja,
  atualizarFaixasAceite,
  atualizarHorariosLoja,
  atualizarPrazoAceite,
  atualizarRegrasPedido,
} from '@/servicos/lojas.servico';
import { errosDaValidacao, type ErrosFormulario } from '@/utilitarios/erros-formulario';
import { camposDosHorarios } from '@/utilitarios/horario';
import {
  CAMPO_AMARELO,
  CAMPO_PRAZO,
  CAMPO_VERMELHO,
  entradaDosDados,
  type ParteLoja,
  type RascunhoLoja,
} from '@/utilitarios/rascunho-loja';
import { entradaDasRegras } from '@/utilitarios/regras-pedido';

/** Nome de cada parte nas mensagens de falha. */
export const NOMES_PARTES: Readonly<Record<ParteLoja, string>> = {
  dados: 'Contato e endereço',
  regras: 'Regras de pedido',
  prazo: 'Prazo de aceite',
  faixas: 'Alertas da coluna Novo',
  horarios: 'Horário de funcionamento',
};

/** Os campos de cada parte, na ordem da tela (o foco vai para o primeiro com erro). */
export function camposDaParte(parte: ParteLoja, { horarios }: RascunhoLoja): readonly string[] {
  return parte === 'horarios' ? camposDosHorarios(horarios) : CAMPOS[parte];
}

const CAMPOS: Readonly<Record<Exclude<ParteLoja, 'horarios'>, readonly string[]>> = {
  dados: [
    'nome',
    'telefone',
    'endereco.cep',
    'endereco.numero',
    'endereco.logradouro',
    'endereco.complemento',
    'endereco.bairro',
    'endereco.cidade',
    'endereco.uf',
    'pontoLoja',
  ],
  regras: ['pedidoMinimo', 'tempoEstimadoEntregaMinutos', 'tempoEstimadoRetiradaMinutos'],
  prazo: [CAMPO_PRAZO],
  faixas: [CAMPO_AMARELO, CAMPO_VERMELHO],
};

/** Campo vazio é erro, não zero: o `Number('')` do contrato valeria 0, então ele vira `undefined`. */
const percentualPreenchido = z.number({ error: 'Preencha o percentual.' });
const esquemaFaixas = z
  .object({ faixasAceite: z.object({ percentualAmarelo: percentualPreenchido, percentualVermelho: percentualPreenchido }) })
  .and(atualizarFaixasAceiteEntradaSchema);

function numeroOuAusente(texto: string): number | undefined {
  return texto === '' ? undefined : Number(texto);
}

/** A parte conferida pelo contrato: pronta para enviar, ou os erros dos campos dela. */
export type ParteConferida = { readonly enviar: (tokenAcesso: string) => Promise<LojaPainel> } | { readonly erros: ErrosFormulario };

function conferir<E>(esquema: ZodType<E>, entrada: unknown, rota: (tokenAcesso: string, entrada: E) => Promise<LojaPainel>): ParteConferida {
  const resultado = esquema.safeParse(entrada);
  return resultado.success
    ? { enviar: (tokenAcesso) => rota(tokenAcesso, resultado.data) }
    : { erros: errosDaValidacao(resultado.error) };
}

/** O pino só vai junto dos dados quando o lojista o conferiu (p12); sem ele, o servidor decide pelo modo (S6-3). */
const CONFERENCIAS: Readonly<Record<ParteLoja, (rascunho: RascunhoLoja, pinoConferido: Coordenadas | null) => ParteConferida>> = {
  dados: ({ dados }, pinoConferido) =>
    conferir(
      atualizarDadosLojaEntradaSchema,
      { ...entradaDosDados(dados), ...(pinoConferido === null ? {} : { pontoLoja: pinoConferido }) },
      atualizarDadosLoja,
    ),
  regras: ({ regras }) => conferir(atualizarRegrasPedidoEntradaSchema, entradaDasRegras(regras), atualizarRegrasPedido),
  prazo: ({ prazo }) =>
    conferir(atualizarPrazoAceiteEntradaSchema, { [CAMPO_PRAZO]: Number(prazo[CAMPO_PRAZO]) }, atualizarPrazoAceite),
  faixas: ({ faixas }) =>
    conferir(
      esquemaFaixas,
      {
        faixasAceite: {
          percentualAmarelo: numeroOuAusente(faixas[CAMPO_AMARELO]),
          percentualVermelho: numeroOuAusente(faixas[CAMPO_VERMELHO]),
        },
      },
      atualizarFaixasAceite,
    ),
  horarios: ({ horarios }) => conferir(atualizarHorariosLojaEntradaSchema, { horarios }, atualizarHorariosLoja),
};

export function conferirParte(parte: ParteLoja, rascunho: RascunhoLoja, pinoConferido: Coordenadas | null): ParteConferida {
  return CONFERENCIAS[parte](rascunho, pinoConferido);
}
