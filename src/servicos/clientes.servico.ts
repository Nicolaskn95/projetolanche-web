import {
  type HistoricoPedidosCliente,
  type ListaClientes,
  rotaExcluirDadosCliente,
  rotaListarClientes,
  rotaListarPedidosCliente,
} from '@/contratos';

import { chamarRotaSemCorpo } from './api/cliente-http';
import { chamarRotaPaginada } from './api/com-cursor';

/*
 * Clientes da loja no painel (RF13): sempre os da loja da sessão, identificada pelo token de acesso;
 * nada aqui envia identificador de loja (RNF14). Chame por `useSessao().chamarAutenticado`.
 */

/** `GET /api/painel/clientes`: uma página de clientes, do último pedido mais recente para o mais antigo. */
export function listarClientes(tokenAcesso: string, cursor?: string): Promise<ListaClientes> {
  return chamarRotaPaginada(rotaListarClientes, tokenAcesso, cursor);
}

/** `GET /api/painel/clientes/:clienteId/pedidos`: o cliente e uma página do histórico dele. */
export function listarPedidosCliente(
  tokenAcesso: string,
  clienteId: string,
  cursor?: string,
): Promise<HistoricoPedidosCliente> {
  return chamarRotaPaginada(rotaListarPedidosCliente, tokenAcesso, cursor, { clienteId });
}

/** `DELETE /api/painel/clientes/:clienteId`: apaga os dados pessoais do cliente (RNF09); responde 204 sem corpo. */
export function excluirDadosCliente(tokenAcesso: string, clienteId: string): Promise<void> {
  return chamarRotaSemCorpo(rotaExcluirDadosCliente, { tokenAcesso, parametros: { clienteId } });
}
