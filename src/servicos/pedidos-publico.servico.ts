import { type CriarPedidoEntrada, type PedidoPublico, rotaCriarPedido } from '@/contratos';

import { chamarRotaComCorpo } from './api/cliente-http';

/*
 * Pedido feito pelo cliente final (RF03 a RF06, RNF10): a loja vem só do slug da URL; nada de
 * token nem `tenantId` (RNF14). Chamada do navegador, no checkout.
 */

/** `POST /api/publico/lojas/:slug/pedidos`: cria o pedido; a mesma chave devolve o mesmo pedido (RNF10). */
export function criarPedido(slug: string, entrada: CriarPedidoEntrada): Promise<PedidoPublico> {
  return chamarRotaComCorpo(rotaCriarPedido, { parametros: { slug }, corpo: entrada });
}
