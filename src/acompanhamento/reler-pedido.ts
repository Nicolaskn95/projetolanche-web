import type { PedidoPublico } from '@/contratos';
import { obterPedidoAcompanhamento } from '@/servicos/pedidos-publico.servico';

/**
 * Relê o pedido pela rota (a fonte da verdade, seção 11.12) e entrega o de agora a `aoAtualizar`.
 * Se a leitura falhar, a página continua com o pedido que já mostra.
 */
export function relerPedido(slug: string, token: string, aoAtualizar: (pedido: PedidoPublico) => void): Promise<void> {
  return obterPedidoAcompanhamento(slug, token).then(aoAtualizar, () => undefined);
}
