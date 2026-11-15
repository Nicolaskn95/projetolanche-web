'use client';

import { useState } from 'react';

import {
  atualizarCorPrincipalEntradaSchema,
  type CorHex,
  corHexSchema,
  type LojaPainel,
} from '@/contratos';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { atualizarCorPrincipal } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';

import { CartaoFormulario } from '../loja/cartao-formulario';

const CAMPO_COR = 'corPrincipal';

interface PropriedadesFormularioCor {
  readonly loja: LojaPainel;
  /** A última cor válida escolhida, mostrada no seletor e na prévia. */
  readonly corValida: CorHex;
  /** Chamada a cada cor válida, antes de salvar, para a prévia acompanhar. */
  readonly aoEscolherCor: (cor: CorHex) => void;
  readonly aoSalvar: (loja: LojaPainel) => void;
}

/**
 * Cor principal do cardápio (RF12): pelo seletor do navegador ou pelo código `#RRGGBB`,
 * validada por `corHexSchema` antes do envio.
 */
export function FormularioCor({ loja, corValida, aoEscolherCor, aoSalvar }: PropriedadesFormularioCor) {
  const { chamarAutenticado } = useSessao();
  const [codigo, setCodigo] = useState<string>(loja.corPrincipal);
  const { erros, enviando, concluido, aoEnviar, limparAvisos } = useEnvioFormulario({
    esquema: atualizarCorPrincipalEntradaSchema,
    campos: [CAMPO_COR],
    enviar: (entrada) => chamarAutenticado((token) => atualizarCorPrincipal(token, entrada)),
    aoConcluir: aoSalvar,
    continuaNaTela: true,
  });

  function mudarCodigo(novo: string) {
    setCodigo(novo);
    limparAvisos();
    const cor = corHexSchema.safeParse(novo.trim());
    if (cor.success) {
      aoEscolherCor(cor.data);
    }
  }

  return (
    <CartaoFormulario
      titulo="Cor principal"
      descricao="Pinta os botões e o cabeçalho do seu cardápio. O texto sobre ela fica preto ou branco, o que for mais legível."
      erroGeral={erros.geral}
      enviando={enviando}
      avisoConcluido={concluido ? 'Cor salva.' : undefined}
      rotuloBotao="Salvar cor"
      textoEnviando="Salvando…"
      aoEnviar={(evento) => void aoEnviar(evento)}
    >
      <div className="flex items-start gap-3">
        {/* O espaço do topo alinha o seletor com o campo, abaixo do rótulo. */}
        <div className="pt-7">
          <input
            type="color"
            aria-label="Escolher no seletor"
            value={corValida.toLowerCase()}
            onChange={(evento) => mudarCodigo(evento.target.value)}
            className="block size-12 cursor-pointer rounded-xl border border-borda bg-superficie p-1 shadow-xs transition-colors hover:border-texto-suave focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto"
          />
        </div>
        <CampoTexto
          nome={CAMPO_COR}
          rotulo="Código da cor"
          dica="No formato #RRGGBB, como #C2410C."
          value={codigo}
          onChange={(evento) => mudarCodigo(evento.target.value)}
          maxLength={9}
          autoComplete="off"
          spellCheck={false}
          className="max-w-xs flex-1"
          erro={erros.campos[CAMPO_COR]}
        />
      </div>
    </CartaoFormulario>
  );
}
