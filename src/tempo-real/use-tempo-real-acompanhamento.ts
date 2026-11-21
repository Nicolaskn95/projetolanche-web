'use client';

import { useEffect } from 'react';

import { relerPedido } from '@/acompanhamento/reler-pedido';
import { canalAcompanhamento, eventoPedidoAtualizadoAcompanhamento, type PedidoPublico } from '@/contratos';

import { abrirCanal, acompanharCanal, ouvinte } from './conexao-tempo-real';

/**
 * O canal `/acompanhamento` da página do pedido (RF17: "atualizada sem recarregar", seção 11.12):
 * a cada connect relê o pedido pela rota; cada `pedido:atualizado` entrega o pedido novo a
 * `aoAtualizar`. A credencial é só o slug e o token de acompanhamento da URL.
 */
export function useTempoRealAcompanhamento(
  slug: string,
  tokenAcompanhamento: string,
  aoAtualizar: (pedido: PedidoPublico) => void,
) {
  useEffect(() => {
    const conexao = abrirCanal(canalAcompanhamento, () => ({ slug, tokenAcompanhamento }));
    acompanharCanal(conexao, () => void relerPedido(slug, tokenAcompanhamento, aoAtualizar), [
      ouvinte(eventoPedidoAtualizadoAcompanhamento, ({ pedido }) => aoAtualizar(pedido)),
    ]);
    return conexao.desconectar;
  }, [slug, tokenAcompanhamento, aoAtualizar]);
}
