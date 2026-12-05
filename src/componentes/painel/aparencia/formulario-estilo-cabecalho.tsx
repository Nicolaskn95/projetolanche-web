'use client';

import type { CSSProperties, ReactNode } from 'react';

import {
  atualizarEstiloCabecalhoEntradaSchema,
  type CorHex,
  ESTILOS_CABECALHO,
  type EstiloCabecalho,
  type LojaPainel,
} from '@/contratos';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { atualizarEstiloCabecalho } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { variaveisTema } from '@/tema/contraste';
import { ROTULOS_ESTILO_CABECALHO } from '@/tema/estilos-cabecalho';

import { CartaoFormulario } from '../loja/cartao-formulario';

interface PropriedadesFormularioEstiloCabecalho {
  /** A cor em edição: as miniaturas já nascem nela. */
  readonly corPrincipal: CorHex;
  readonly estiloEscolhido: EstiloCabecalho;
  /** Chamada a cada escolha, antes de salvar, para a prévia acompanhar. */
  readonly aoEscolher: (estilo: EstiloCabecalho) => void;
  readonly aoSalvar: (loja: LojaPainel) => void;
}

const LINHA = 'h-1 rounded-full bg-texto/35';
const LOGO = 'size-3.5 shrink-0 rounded-full bg-superficie ring-2 ring-fundo';

/** Desenho esquemático de cada estilo; só decorativo, o rótulo ao lado dá o nome. */
const MINIATURAS: Readonly<Record<EstiloCabecalho, ReactNode>> = {
  toldo: (
    <>
      <div className="borda-toldo flex h-8 items-center gap-1.5 bg-principal px-2">
        <span className={LOGO} />
        <span className="h-1 w-8 rounded-full bg-principal-contraste/70" />
      </div>
    </>
  ),
  capa: (
    <>
      <div className="h-8 bg-principal" />
      <div className="-mt-2 flex flex-col gap-1 px-2">
        <span className={LOGO} />
        <span className={`${LINHA} w-8`} />
      </div>
    </>
  ),
  compacto: (
    <div className="flex h-4 items-center gap-1 bg-principal px-1.5 shadow-sm">
      <span className="size-2 rounded-full bg-superficie" />
      <span className="h-1 w-6 rounded-full bg-principal-contraste/70" />
    </div>
  ),
  cartao: (
    <>
      <div className="h-8 bg-principal" />
      <div className="-mt-3 flex items-center gap-1 rounded-lg bg-superficie p-1.5 mx-1.5 shadow-md ring-1 ring-borda">
        <span className={LOGO} />
        <span className={`${LINHA} w-8`} />
      </div>
    </>
  ),
  parallax: (
    <div className="relative flex h-14 items-end gap-1 bg-principal p-1.5">
      <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
      <span className="relative size-3.5 shrink-0 rounded-full bg-superficie" />
      <span className="relative mb-1 h-1 w-8 rounded-full bg-white/80" />
    </div>
  ),
};

/** Estilo do cabeçalho do cardápio (RF36): miniaturas desenhadas num grupo de rádios. */
export function FormularioEstiloCabecalho({
  corPrincipal,
  estiloEscolhido,
  aoEscolher,
  aoSalvar,
}: PropriedadesFormularioEstiloCabecalho) {
  const { chamarAutenticado } = useSessao();
  const { erros, enviando, concluido, aoEnviar, limparAvisos } = useEnvioFormulario({
    esquema: atualizarEstiloCabecalhoEntradaSchema,
    campos: ['estiloCabecalho'],
    enviar: (entrada) => chamarAutenticado((token) => atualizarEstiloCabecalho(token, entrada)),
    aoConcluir: aoSalvar,
    continuaNaTela: true,
  });

  return (
    <CartaoFormulario
      titulo="Estilo do cabeçalho"
      descricao="O formato do topo do cardápio. Os estilos com foto usam a capa enviada acima; sem foto, a cor da loja."
      erroGeral={erros.geral}
      enviando={enviando}
      avisoConcluido={concluido ? 'Estilo salvo.' : undefined}
      rotuloBotao="Salvar estilo"
      textoEnviando="Salvando…"
      aoEnviar={(evento) => void aoEnviar(evento)}
    >
      <fieldset
        role="radiogroup"
        aria-label="Estilo do cabeçalho"
        style={variaveisTema(corPrincipal) as CSSProperties}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3"
      >
        {ESTILOS_CABECALHO.map((estilo) => (
          <label
            key={estilo}
            className="flex cursor-pointer flex-col gap-2 rounded-2xl border border-borda p-2 transition-colors hover:border-texto-suave has-checked:border-texto has-checked:bg-fundo has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-texto"
          >
            <input
              type="radio"
              name="estiloCabecalho"
              value={estilo}
              checked={estiloEscolhido === estilo}
              onChange={() => {
                limparAvisos();
                aoEscolher(estilo);
              }}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className="block h-16 overflow-hidden rounded-xl border border-borda bg-fundo"
            >
              {MINIATURAS[estilo]}
            </span>
            <span className="text-center text-sm font-semibold">{ROTULOS_ESTILO_CABECALHO[estilo]}</span>
          </label>
        ))}
      </fieldset>
    </CartaoFormulario>
  );
}
