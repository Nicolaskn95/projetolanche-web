'use client';

import { type FormEvent, useState } from 'react';
import { z } from 'zod';

import { atualizarFaixasAceiteEntradaSchema, atualizarPrazoAceiteEntradaSchema, type LojaPainel } from '@/contratos';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { atualizarFaixasAceite, atualizarPrazoAceite } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import {
  errosDaValidacao,
  errosDoEnvio,
  mensagemDoErro,
  type ErrosFormulario,
  lerCamposFormulario,
  primeiroCampoComErro,
  SEM_ERROS,
} from '@/utilitarios/erros-formulario';
import { somenteDigitos } from '@/utilitarios/formatar-contato';
import { minutosDaFaixa } from '@/utilitarios/prazo-aceite';

import { CartaoFormulario } from './cartao-formulario';

const PRAZO = 'prazoAceiteMinutos';
const AMARELO = 'faixasAceite.percentualAmarelo';
const VERMELHO = 'faixasAceite.percentualVermelho';
const CAMPOS_PRAZO = [PRAZO];
const CAMPOS_FAIXAS = [AMARELO, VERMELHO];
const CAMPOS = [...CAMPOS_PRAZO, ...CAMPOS_FAIXAS];

/** Campo vazio é erro, não zero: o `Number('')` do contrato valeria 0, então ele vira `undefined`. */
const percentualPreenchido = z.number({ error: 'Preencha o percentual.' });
const esquemaFaixas = z
  .object({
    faixasAceite: z.object({ percentualAmarelo: percentualPreenchido, percentualVermelho: percentualPreenchido }),
  })
  .and(atualizarFaixasAceiteEntradaSchema);

function numeroOuAusente(texto: string): number | undefined {
  return texto === '' ? undefined : Number(texto);
}

/** O prazo digitado quando vale (inteiro de 5 a 60); senão `undefined` (S4-2). */
function prazoValido(texto: string): number | undefined {
  const resultado = atualizarPrazoAceiteEntradaSchema.safeParse({ [PRAZO]: Number(texto) });
  return resultado.success ? resultado.data.prazoAceiteMinutos : undefined;
}

/** Mensagem da API como parte de uma frase: sem o ponto final dela, para o ponto da frase fechar. */
function frase(inicio: string, mensagem: string): string {
  return `${inicio}: ${mensagem.replace(/\.$/u, '')}.`;
}

/** Tenta uma rota; devolve a loja ou os erros do envio (a outra rota continua valendo, S4-1). */
async function tentar(
  enviar: () => Promise<LojaPainel>,
  campos: readonly string[],
  inicioDaMensagem: string,
): Promise<{ readonly loja?: LojaPainel; readonly erros?: ErrosFormulario }> {
  try {
    return { loja: await enviar() };
  } catch (erro) {
    const erros = errosDoEnvio(erro, campos);
    return { erros: { campos: erros.campos, geral: frase(inicioDaMensagem, mensagemDoErro(erro)) } };
  }
}

type Entradas = {
  readonly prazo: z.output<typeof atualizarPrazoAceiteEntradaSchema>;
  readonly faixas: z.output<typeof esquemaFaixas>;
};

/** Confere os dois lados antes de enviar: com erro em qualquer um, nada é enviado (S4-1). */
function conferirCampos(
  campos: Record<string, string>,
): { readonly entradas: Entradas } | { readonly erros: ErrosFormulario } {
  const prazo = atualizarPrazoAceiteEntradaSchema.safeParse({ [PRAZO]: Number(campos[PRAZO]) });
  const faixas = esquemaFaixas.safeParse({
    faixasAceite: {
      percentualAmarelo: numeroOuAusente(campos[AMARELO]),
      percentualVermelho: numeroOuAusente(campos[VERMELHO]),
    },
  });
  if (prazo.success && faixas.success) {
    return { entradas: { prazo: prazo.data, faixas: faixas.data } };
  }
  return {
    erros: {
      campos: {
        ...(prazo.success ? {} : errosDaValidacao(prazo.error).campos),
        ...(faixas.success ? {} : errosDaValidacao(faixas.error).campos),
      },
    },
  };
}

type Chamar = ReturnType<typeof useSessao>['chamarAutenticado'];

/** As duas rotas, sempre as duas e nesta ordem, mesmo que a primeira falhe (S4-1). */
async function enviarAsDuas(chamar: Chamar, { prazo, faixas }: Entradas) {
  const resultados = [
    await tentar(
      () => chamar((token) => atualizarPrazoAceite(token, prazo)),
      CAMPOS_PRAZO,
      'O prazo de aceite não foi salvo',
    ),
    await tentar(
      () => chamar((token) => atualizarFaixasAceite(token, faixas)),
      CAMPOS_FAIXAS,
      'Os alertas da coluna Novo não foram salvos',
    ),
  ];
  return {
    lojas: resultados.flatMap(({ loja }) => (loja === undefined ? [] : [loja])),
    falhas: resultados.flatMap(({ erros }) => (erros === undefined ? [] : [erros])),
  };
}

function juntarFalhas(falhas: readonly ErrosFormulario[]): ErrosFormulario {
  return {
    campos: Object.assign({}, ...falhas.map((erro) => erro.campos)) as ErrosFormulario['campos'],
    geral: falhas.map((erro) => erro.geral).join(' '),
  };
}

interface PropriedadesFormularioAceite {
  readonly loja: LojaPainel;
  /** Recebe a loja que cada rota devolveu, na ordem; a última que deu certo fica na tela. */
  readonly aoSalvar: (loja: LojaPainel) => void;
}

/**
 * "Aceite do pedido" (R4-1): prazo de aceite (RF37) e alertas da coluna Novo (item 14) com um botão só.
 * Confere os dois lados antes de enviar e salva pelas duas rotas, sempre as duas (S4-1).
 */
export function FormularioAceite({ loja, aoSalvar }: PropriedadesFormularioAceite) {
  const { chamarAutenticado } = useSessao();
  const [prazo, setPrazo] = useState(String(loja.prazoAceiteMinutos));
  const [amarelo, setAmarelo] = useState(String(loja.faixasAceite.percentualAmarelo));
  const [vermelho, setVermelho] = useState(String(loja.faixasAceite.percentualVermelho));
  const [erros, setErros] = useState<ErrosFormulario>(SEM_ERROS);
  const [enviando, setEnviando] = useState(false);
  const [concluido, setConcluido] = useState(false);

  function limparAvisos() {
    setErros(SEM_ERROS);
    setConcluido(false);
  }

  function mostrar(formulario: HTMLFormElement, novos: ErrosFormulario) {
    setErros(novos);
    const campo = primeiroCampoComErro(novos, CAMPOS);
    if (campo !== undefined) {
      (formulario.elements.namedItem(campo) as HTMLElement).focus();
    }
  }

  async function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    setConcluido(false);
    const conferido = conferirCampos(lerCamposFormulario(formulario));
    if ('erros' in conferido) {
      mostrar(formulario, conferido.erros);
      return;
    }
    setErros(SEM_ERROS);
    setEnviando(true);
    const { lojas, falhas } = await enviarAsDuas(chamarAutenticado, conferido.entradas);
    setEnviando(false);
    lojas.forEach(aoSalvar);
    if (falhas.length === 0) {
      setConcluido(true);
      return;
    }
    mostrar(formulario, juntarFalhas(falhas));
  }

  function campo(nome: string, rotulo: string, dica: string, valor: string, mudar: (texto: string) => void) {
    return (
      <CampoTexto
        nome={nome}
        rotulo={rotulo}
        dica={dica}
        inputMode="numeric"
        autoComplete="off"
        value={valor}
        onChange={(evento) => {
          limparAvisos();
          mudar(somenteDigitos(evento.target.value));
        }}
        erro={erros.campos[nome]}
      />
    );
  }

  const prazoDigitado = prazoValido(prazo);

  return (
    <CartaoFormulario
      nivelTitulo="h3"
      titulo="Aceite do pedido"
      descricao="Pedido em Novo sem resposta nesse prazo é cancelado automaticamente e o cliente é avisado. O cancelamento automático não pode ser desligado. O novo prazo vale para os pedidos que chegarem depois de salvar."
      erroGeral={erros.geral}
      enviando={enviando}
      avisoConcluido={concluido ? 'Aceite salvo.' : undefined}
      rotuloBotao="Salvar aceite"
      textoEnviando="Salvando…"
      aoEnviar={(evento) => void aoEnviar(evento)}
    >
      {campo(PRAZO, 'Prazo de aceite (minutos)', 'De 5 a 60 minutos.', prazo, setPrazo)}
      <div className="flex flex-col gap-4 border-t border-borda pt-6">
        <p className="max-w-prose text-base leading-relaxed text-texto-suave">
          Quanto do prazo de aceite precisa passar para o cartão do pedido ficar amarelo e depois vermelho no Kanban.
        </p>
        <div className="grid gap-5 sm:grid-cols-2">
          {campo(AMARELO, 'Início do amarelo (%)', 'De 0 a 99.', amarelo, setAmarelo)}
          {campo(VERMELHO, 'Início do vermelho (%)', 'De 0 a 99.', vermelho, setVermelho)}
        </div>
        {prazoDigitado !== undefined && (
          <p className="text-sm font-semibold text-texto-suave">
            No prazo de {prazoDigitado} min: amarelo aos {minutosDaFaixa(prazoDigitado, Number(amarelo))} min, vermelho
            aos {minutosDaFaixa(prazoDigitado, Number(vermelho))} min.
          </p>
        )}
      </div>
    </CartaoFormulario>
  );
}
