'use client';

import type { CSSProperties } from 'react';

import {
  atualizarPadraoFundoEntradaSchema,
  type CorHex,
  type LojaPainel,
  PADROES_FUNDO,
  type PadraoFundo,
} from '@/contratos';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { atualizarPadraoFundo } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { variaveisTema } from '@/tema/contraste';
import { classePadraoFundo, ROTULOS_PADRAO_FUNDO } from '@/tema/padroes-fundo';
import { juntarClasses } from '@/utilitarios/juntar-classes';

import { CartaoFormulario } from '../loja/cartao-formulario';

interface PropriedadesFormularioPadraoFundo {
  /** A cor em edição: as miniaturas já nascem nela. */
  readonly corPrincipal: CorHex;
  readonly padraoEscolhido: PadraoFundo;
  /** Chamada a cada escolha, antes de salvar, para a prévia acompanhar. */
  readonly aoEscolher: (padrao: PadraoFundo) => void;
  readonly aoSalvar: (loja: LojaPainel) => void;
}

/** Padrão decorativo do fundo do cardápio (RF35): miniaturas num grupo de rádios. */
export function FormularioPadraoFundo({
  corPrincipal,
  padraoEscolhido,
  aoEscolher,
  aoSalvar,
}: PropriedadesFormularioPadraoFundo) {
  const { chamarAutenticado } = useSessao();
  const { erros, enviando, concluido, aoEnviar, limparAvisos } = useEnvioFormulario({
    esquema: atualizarPadraoFundoEntradaSchema,
    campos: ['padraoFundo'],
    enviar: (entrada) => chamarAutenticado((token) => atualizarPadraoFundo(token, entrada)),
    aoConcluir: aoSalvar,
    continuaNaTela: true,
  });

  return (
    <CartaoFormulario
      titulo="Padrão de fundo"
      descricao="Um desenho discreto, na cor da sua loja, atrás do cardápio. Os cartões dos produtos continuam lisos."
      erroGeral={erros.geral}
      enviando={enviando}
      avisoConcluido={concluido ? 'Padrão salvo.' : undefined}
      rotuloBotao="Salvar padrão"
      textoEnviando="Salvando…"
      aoEnviar={(evento) => void aoEnviar(evento)}
    >
      <fieldset
        role="radiogroup"
        aria-label="Padrão de fundo"
        style={variaveisTema(corPrincipal) as CSSProperties}
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {PADROES_FUNDO.map((padrao) => (
          <label
            key={padrao}
            className="flex cursor-pointer flex-col gap-2 rounded-2xl border border-borda p-2 transition-colors hover:border-texto-suave has-checked:border-texto has-checked:bg-fundo has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-texto"
          >
            <input
              type="radio"
              name="padraoFundo"
              value={padrao}
              checked={padraoEscolhido === padrao}
              onChange={() => {
                limparAvisos();
                aoEscolher(padrao);
              }}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={juntarClasses('h-16 rounded-xl border border-borda bg-fundo', classePadraoFundo(padrao))}
            />
            <span className="text-center text-sm font-semibold">{ROTULOS_PADRAO_FUNDO[padrao]}</span>
          </label>
        ))}
      </fieldset>
    </CartaoFormulario>
  );
}
