'use client';

import { useEffect, useEffectEvent } from 'react';

import { useSessaoLojista } from '@/componentes/painel/casca-painel';
import { canalPainel, type CargaWhatsappAtualizado, eventoWhatsappAtualizado } from '@/contratos';
import { useSessao } from '@/sessao/provedor-sessao';

import { abrirCanal, acompanharCanal, ouvinte } from './conexao-tempo-real';

/**
 * O canal `/painel` da tela de WhatsApp (RF30, seção 11.12): a cada connect chama `reler`;
 * `whatsapp:atualizado` chega a `aoAtualizar` já validado, e a carga fora do contrato é descartada
 * e provoca `reler`. Mesma regra de token e renovação do Kanban.
 */
export function useTempoRealWhatsapp(reler: () => void, aoAtualizar: (carga: CargaWhatsappAtualizado) => void) {
  const { renovar } = useSessao();
  const { tokenAcesso } = useSessaoLojista();

  const releu = useEffectEvent(reler);
  const atualizou = useEffectEvent(aoAtualizar);
  const renovarSessao = useEffectEvent(() => void renovar().catch(() => undefined));

  useEffect(() => {
    const conexao = abrirCanal(canalPainel, () => ({ tokenAcesso }));
    conexao.aoSerDesconectadaPeloServidor(() => renovarSessao());
    acompanharCanal(conexao, () => releu(), [ouvinte(eventoWhatsappAtualizado, (carga) => atualizou(carga))]);
    return conexao.desconectar;
  }, [tokenAcesso]);
}
