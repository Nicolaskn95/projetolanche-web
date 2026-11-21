'use client';

import { useState } from 'react';

import { useCancelarPedido } from '@/acompanhamento/use-cancelar-pedido';
import { CabecalhoComVolta } from '@/componentes/cardapio/cabecalho-com-volta';
import type { LojaPublica, PedidoPublico } from '@/contratos';
import { useTempoRealAcompanhamento } from '@/tempo-real/use-tempo-real-acompanhamento';

import { CancelarPedido } from './cancelar-pedido';
import { ComandaDoPedido } from './comanda-do-pedido';
import { SituacaoDoPedido } from './situacao-do-pedido';

interface PropriedadesTela {
  readonly loja: LojaPublica;
  /** O pedido lido no servidor, na primeira renderização (seção 3.8). */
  readonly pedidoInicial: PedidoPublico;
}

/**
 * A página de acompanhamento (`/<slug>/pedidos/<token>`), pensada para o celular (RNF06): o status
 * de agora, a previsão e o motivo (RF17, RF26), os itens e o total, e o cancelamento enquanto o
 * servidor deixar (`podeCancelar`, RF19). Atualiza sozinha pelo canal `/acompanhamento` (RF17).
 */
export function TelaAcompanhamento({ loja, pedidoInicial }: PropriedadesTela) {
  const [pedido, setPedido] = useState(pedidoInicial);
  const cancelamento = useCancelarPedido(loja.slug, pedido.tokenAcompanhamento, setPedido);
  useTempoRealAcompanhamento(loja.slug, pedido.tokenAcompanhamento, setPedido);
  return (
    <>
      <CabecalhoComVolta slug={loja.slug} titulo="Seu pedido" nomeLoja={loja.nome} />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 pt-8 pb-16">
        <SituacaoDoPedido pedido={pedido} />
        {cancelamento.erro !== null && (
          <p role="alert" className="rounded-2xl border border-erro/40 bg-erro-fundo px-4 py-3 font-medium text-erro">
            {cancelamento.erro}
          </p>
        )}
        <ComandaDoPedido pedido={pedido} />
        {pedido.podeCancelar && (
          <CancelarPedido numero={pedido.numero} enviando={cancelamento.enviando} aoConfirmar={cancelamento.cancelar} />
        )}
      </main>
    </>
  );
}
