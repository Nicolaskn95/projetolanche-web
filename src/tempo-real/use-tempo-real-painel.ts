'use client';

import {
  eventoPedidoAtualizadoPainel,
  eventoPedidoRecebido,
  type ListaPedidosPainel,
  type PedidoPainel,
} from '@/contratos';
import { useFuncaoEstavel } from '@/ganchos/use-funcao-estavel';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { comPedidoAtual } from '@/utilitarios/pedidos-kanban';

import { ouvinte } from './conexao-tempo-real';
import { useOuvirCanalPainel } from './use-ouvir-canal-painel';

/** O que o canal faz com a lista "Estornos de hoje" (RF26, E3-5 (b)): relê a cada connect e põe o pedido que chegou. */
interface EstornosDoPainel {
  readonly recarregar: () => void;
  readonly registrar: (pedido: PedidoPainel) => void;
}

/**
 * O canal `/painel` do Kanban (RF09, seção 11.12): a cada connect relê a lista; `pedido:recebido`
 * põe o pedido na lista e chama `aoChegarPedido` (o alerta, uma vez por pedido, E2-6);
 * `pedido:atualizado` troca o pedido (recusado ou cancelado sai das colunas sozinho) e o entrega à
 * lista de estornos, que também é relida a cada connect.
 *
 * Reutiliza a conexão única do `ProvedorTempoRealPainel` quando presente (seção 3.8).
 */
export function useTempoRealPainel(
  { atualizar, recarregar }: AcoesRecurso<ListaPedidosPainel>,
  aoChegarPedido: () => void,
  estornos: EstornosDoPainel,
) {
  const trocar = useFuncaoEstavel((pedido: PedidoPainel) => atualizar((lista) => comPedidoAtual(lista, pedido)));
  const atualizou = useFuncaoEstavel((pedido: PedidoPainel) => {
    trocar(pedido);
    estornos.registrar(pedido);
  });
  const chegou = useFuncaoEstavel((pedido: PedidoPainel) => {
    trocar(pedido);
    aoChegarPedido();
  });

  useOuvirCanalPainel(
    () => {
      recarregar();
      estornos.recarregar();
    },
    () => [
      ouvinte(eventoPedidoRecebido, ({ pedido }) => chegou(pedido)),
      ouvinte(eventoPedidoAtualizadoPainel, ({ pedido }) => atualizou(pedido)),
    ],
  );
}
