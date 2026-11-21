import {
  type CriarPedidoEntrada,
  type PedidoPublico,
  rotaCancelarPedidoCliente,
  rotaCriarPedido,
  rotaObterPedidoAcompanhamento,
} from '@/contratos';

import { chamarRotaComCorpo } from './api/cliente-http';

/*
 * Pedido feito pelo cliente final (RF03 a RF06, RF17, RF19, RNF10): a loja vem só do slug da URL e
 * o pedido, do token de acompanhamento; nada de token de sessão nem `tenantId` (RNF14).
 */

/** `POST /api/publico/lojas/:slug/pedidos`: cria o pedido; a mesma chave devolve o mesmo pedido (RNF10). */
export function criarPedido(slug: string, entrada: CriarPedidoEntrada): Promise<PedidoPublico> {
  return chamarRotaComCorpo(rotaCriarPedido, { parametros: { slug }, corpo: entrada });
}

/** `GET /api/publico/lojas/:slug/pedidos/:tokenAcompanhamento`: o pedido da página de acompanhamento (RF17). */
export function obterPedidoAcompanhamento(slug: string, tokenAcompanhamento: string): Promise<PedidoPublico> {
  return chamarRotaComCorpo(rotaObterPedidoAcompanhamento, { parametros: { slug, tokenAcompanhamento } });
}

/** `POST .../pedidos/:tokenAcompanhamento/cancelamento`: o cliente cancela o pedido (RF19). */
export function cancelarPedidoCliente(slug: string, tokenAcompanhamento: string): Promise<PedidoPublico> {
  return chamarRotaComCorpo(rotaCancelarPedidoCliente, { parametros: { slug, tokenAcompanhamento } });
}
