import {
  type AvancarStatusPedidoEntrada,
  type ListaCanceladosAutomaticamente,
  type ListaEstornosPix,
  type ListaPedidosPainel,
  type MotivoPedidoEntrada,
  type PedidoPainel,
  rotaAvancarStatusPedido,
  rotaCancelarPedidoLoja,
  rotaListarCanceladosAutomaticamente,
  rotaListarEstornosPix,
  rotaListarPedidosPainel,
  rotaRecusarPedido,
} from '@/contratos';

import { alterarPeloId, chamarRotaComCorpo } from './api/cliente-http';

/*
 * Pedidos do Kanban (RF09, RF26): sempre os da loja da sessão, identificada pelo token de acesso;
 * nada aqui envia identificador de loja (RNF14). Chame por `useSessao().chamarAutenticado`.
 */

/** `GET /api/painel/pedidos`: os pedidos das colunas do Kanban, por `criadoEm` crescente. */
export function listarPedidosPainel(tokenAcesso: string): Promise<ListaPedidosPainel> {
  return chamarRotaComCorpo(rotaListarPedidosPainel, { tokenAcesso });
}

/** `GET /api/painel/pedidos/estornos-pix`: os estornos de PIX pedidos hoje, com a situação de cada um (RF26, E3-5 (b)). */
export function listarEstornosPix(tokenAcesso: string): Promise<ListaEstornosPix> {
  return chamarRotaComCorpo(rotaListarEstornosPix, { tokenAcesso });
}

/** `GET /api/painel/pedidos/cancelados-automaticamente`: os pedidos de hoje cancelados por falta de resposta da loja (RF37, RF38). */
export function listarCanceladosAutomaticamente(tokenAcesso: string): Promise<ListaCanceladosAutomaticamente> {
  return chamarRotaComCorpo(rotaListarCanceladosAutomaticamente, { tokenAcesso });
}

/** `POST /api/painel/pedidos/:pedidoId/status`: avança para `acoes.proximoStatus` (seção 5.1). */
export const avancarStatusPedido = alterarPeloId<PedidoPainel, AvancarStatusPedidoEntrada>(
  'pedidoId',
  rotaAvancarStatusPedido,
);

/** `POST /api/painel/pedidos/:pedidoId/recusa`: recusa um pedido `novo`, com o motivo (RF26). */
export const recusarPedido = alterarPeloId<PedidoPainel, MotivoPedidoEntrada>('pedidoId', rotaRecusarPedido);

/** `POST /api/painel/pedidos/:pedidoId/cancelamento`: cancela um pedido em andamento, com o motivo (RF26). */
export const cancelarPedidoLoja = alterarPeloId<PedidoPainel, MotivoPedidoEntrada>(
  'pedidoId',
  rotaCancelarPedidoLoja,
);
