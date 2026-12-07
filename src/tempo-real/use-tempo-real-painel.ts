'use client';

import {
  eventoPedidoAtualizadoPainel,
  eventoPedidoCanceladoAutomaticamente,
  eventoPedidoRecebido,
  type ListaPedidosPainel,
  type PedidoPainel,
} from '@/contratos';
import { useFuncaoEstavel } from '@/ganchos/use-funcao-estavel';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { comPedidoAtual } from '@/utilitarios/pedidos-kanban';

import { ouvinte } from './conexao-tempo-real';
import { useOuvirCanalPainel } from './use-ouvir-canal-painel';

/** Uma lista de hoje, relida a cada connect, que recebe o pedido do evento. */
interface ListaDoPainel {
  readonly recarregar: () => void;
  readonly registrar: (pedido: PedidoPainel) => void;
}

/** O que o Kanban lê além dos pedidos: estornos de hoje (RF26), cancelados automaticamente de hoje (RF38) e a loja (faixas do Novo). */
export interface AuxiliaresDoPainel {
  readonly estornos: ListaDoPainel;
  readonly cancelados: ListaDoPainel;
  readonly loja: { readonly recarregar: () => void };
}

/**
 * O canal `/painel` do Kanban (RF09, seção 11.12): a cada connect relê a lista; `pedido:recebido`
 * põe o pedido na lista e chama `aoChegarPedido` (o alerta, uma vez por pedido, E2-6);
 * `pedido:atualizado` troca o pedido (recusado ou cancelado sai das colunas sozinho) e o entrega à
 * lista de estornos, que também é relida a cada connect. `pedido:cancelado_automaticamente` (RF38)
 * entrega o pedido à lista de cancelados, que avisa o lojista. A loja (faixas do Novo) também é relida a cada connect.
 *
 * Reutiliza a conexão única do `ProvedorTempoRealPainel` quando presente (seção 3.8).
 */
export function useTempoRealPainel(
  { atualizar, recarregar }: AcoesRecurso<ListaPedidosPainel>,
  aoChegarPedido: () => void,
  { estornos, cancelados, loja }: AuxiliaresDoPainel,
) {
  const trocar = useFuncaoEstavel((pedido: PedidoPainel) => atualizar((lista) => comPedidoAtual(lista, pedido)));
  const atualizou = useFuncaoEstavel((pedido: PedidoPainel) => {
    trocar(pedido);
    estornos.registrar(pedido);
  });
  const cancelou = useFuncaoEstavel((pedido: PedidoPainel) => cancelados.registrar(pedido));
  const chegou = useFuncaoEstavel((pedido: PedidoPainel) => {
    trocar(pedido);
    aoChegarPedido();
  });

  useOuvirCanalPainel(
    () => {
      recarregar();
      estornos.recarregar();
      cancelados.recarregar();
      loja.recarregar();
    },
    () => [
      ouvinte(eventoPedidoRecebido, ({ pedido }) => chegou(pedido)),
      ouvinte(eventoPedidoAtualizadoPainel, ({ pedido }) => atualizou(pedido)),
      ouvinte(eventoPedidoCanceladoAutomaticamente, ({ pedido }) => cancelou(pedido)),
    ],
  );
}
