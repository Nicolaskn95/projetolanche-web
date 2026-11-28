'use client';

import { type ChangeEvent, type ReactNode, useState } from 'react';

import { type Cupom, ROTULOS_TIPO_CUPOM, TIPOS_CUPOM, type SalvarCupomEntrada, salvarCupomEntradaSchema } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoSelecao } from '@/componentes/base/campo-selecao';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { useSessao } from '@/sessao/provedor-sessao';
import { limparTextoReais } from '@/utilitarios/dinheiro';
import { entradaDoCupom, textosDoCupom } from '@/utilitarios/cupons';

/** Os campos, na ordem da tela (o foco vai para o primeiro com erro). O valor tem o nome do caminho no contrato. */
const CAMPOS = ['codigo', 'desconto.valor', 'subtotalMinimo', 'validoAte', 'limiteUsos'] as const;

interface PropriedadesFormularioCupom {
  /** Nome do formulário para o leitor de tela (ex: "Novo cupom", "Editar BEMVINDO"). */
  readonly nome: string;
  readonly rotuloBotao: string;
  /** O cupom que o formulário edita; sem ele, os campos começam vazios. */
  readonly cupom?: Cupom;
  /** Chama a rota que grava o cupom, com o token da sessão. */
  readonly salvar: (tokenAcesso: string, entrada: SalvarCupomEntrada) => Promise<Cupom>;
  /** Ao lado do botão de salvar (ex: "Cancelar"). */
  readonly children?: ReactNode;
  /** O primeiro campo recebe o foco ao aparecer (ao abrir a edição, ou depois de cadastrar um). */
  readonly focarAoAbrir: boolean;
  readonly aoConcluir: (cupom: Cupom) => void;
}

/**
 * Os campos de um cupom de valor fixo ou percentual (RF27, seção 5.5), para cadastrar ou editar. Valores em reais na tela e em
 * centavos na rota; validade e limite vazios vão como `null`. Valida pelo contrato antes de enviar e mostra cada
 * erro da API no seu campo. Depois de salvar ele continua travado: quem o usa o tira da tela ou o troca.
 */
export function FormularioCupom({
  nome,
  rotuloBotao,
  cupom,
  salvar,
  focarAoAbrir,
  aoConcluir,
  children,
}: PropriedadesFormularioCupom) {
  const { chamarAutenticado } = useSessao();
  const [inicial] = useState(() => textosDoCupom(cupom));
  const [tipo, setTipo] = useState(inicial.tipo);
  const [valor, setValor] = useState(inicial.valor);
  const percentual = tipo === 'percentual';
  const [subtotalMinimo, setSubtotalMinimo] = useState(inicial.subtotalMinimo);
  const { erros, enviando, aoEnviar, limparAvisos } = useEnvioFormulario<SalvarCupomEntrada, Cupom>({
    esquema: salvarCupomEntradaSchema,
    campos: CAMPOS,
    montarEntrada: entradaDoCupom,
    enviar: (entrada) => chamarAutenticado((token) => salvar(token, entrada)),
    aoConcluir,
  });

  function digitarReais(definir: (texto: string) => void) {
    return (evento: { target: { value: string } }) => {
      limparAvisos();
      definir(limparTextoReais(evento.target.value));
    };
  }

  function digitarValor(evento: { target: { value: string } }) {
    limparAvisos();
    const digitado = evento.target.value;
    setValor(percentual ? digitado.replace(/[^\d,]/gu, '') : limparTextoReais(digitado));
  }

  /** Reais e percentual não se misturam: ao trocar o tipo o campo do valor recomeça vazio. */
  function trocarTipo(evento: ChangeEvent<HTMLSelectElement>) {
    limparAvisos();
    setTipo(evento.target.value);
    setValor('');
  }

  return (
    <form
      noValidate
      aria-label={nome}
      onSubmit={(evento) => void aoEnviar(evento)}
      className="@container flex flex-col gap-4"
    >
      <AvisoErro mensagem={erros.geral} />
      <div className="grid gap-4 @xl:grid-cols-2 @xl:items-start">
        <CampoTexto
          rotulo="Código"
          nome="codigo"
          required
          maxLength={20}
          autoComplete="off"
          autoCapitalize="characters"
          defaultValue={inicial.codigo}
          autoFocus={focarAoAbrir}
          dica="De 3 a 20 letras sem acento ou números. Maiúsculas e minúsculas valem o mesmo."
          erro={erros.campos.codigo}
        />
        <CampoSelecao rotulo="Tipo de desconto" nome="tipo" value={tipo} onChange={trocarTipo}>
          {TIPOS_CUPOM.map((opcao) => (
            <option key={opcao} value={opcao}>
              {ROTULOS_TIPO_CUPOM[opcao]}
            </option>
          ))}
        </CampoSelecao>
        <CampoTexto
          rotulo={percentual ? 'Percentual do desconto' : 'Valor do desconto'}
          nome="desconto.valor"
          required
          inputMode={percentual ? 'numeric' : 'decimal'}
          autoComplete="off"
          placeholder={percentual ? '10' : '5,00'}
          dica={
            percentual
              ? 'Inteiro de 1 a 100, em %. Incide só sobre o subtotal e arredonda para baixo ao centavo.'
              : 'Em reais. Nunca passa do subtotal do pedido.'
          }
          value={valor}
          onChange={digitarValor}
          erro={erros.campos['desconto.valor']}
        />
        <CampoTexto
          rotulo="Subtotal mínimo"
          nome="subtotalMinimo"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          dica="Em reais, sem a taxa de entrega. Vazio é sem mínimo."
          value={subtotalMinimo}
          onChange={digitarReais(setSubtotalMinimo)}
          erro={erros.campos.subtotalMinimo}
        />
        <CampoTexto
          rotulo="Válido até"
          nome="validoAte"
          type="date"
          defaultValue={inicial.validoAte}
          dica="O cupom vale até o fim deste dia. Vazio é sem validade."
          erro={erros.campos.validoAte}
        />
        <CampoTexto
          rotulo="Limite de usos"
          nome="limiteUsos"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          autoComplete="off"
          defaultValue={inicial.limiteUsos}
          dica="Total de pedidos que podem usar o cupom. Vazio é sem limite."
          erro={erros.campos.limiteUsos}
        />
      </div>
      <label className="flex min-h-12 cursor-pointer items-center gap-3 text-base font-semibold">
        <input
          type="checkbox"
          name="umUsoPorCliente"
          defaultChecked={cupom?.umUsoPorCliente}
          className="size-5 cursor-pointer accent-texto focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto"
        />
        Um uso por cliente
      </label>
      <div className="flex flex-wrap gap-2">
        <Botao type="submit" textoCarregando={enviando ? 'Salvando…' : undefined} className="min-h-12">
          {rotuloBotao}
        </Botao>
        {children}
      </div>
    </form>
  );
}
