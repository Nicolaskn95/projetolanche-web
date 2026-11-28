import {
  type HistoricoPedidosCliente,
  type ListaClientes,
  rotaListarClientes,
  rotaListarPedidosCliente,
} from '@/contratos';

import { chamarRotaComCorpo } from './api/cliente-http';

/*
 * Clientes da loja no painel (RF13): sempre os da loja da sessão, identificada pelo token de acesso;
 * nada aqui envia identificador de loja (RNF14). Chame por `useSessao().chamarAutenticado`.
 */

/** A query string só leva o `cursor` quando há uma página seguinte a pedir. */
function comCursor(caminho: string, cursor: string | undefined): `/api/${string}` {
  return (cursor === undefined ? caminho : `${caminho}?${new URLSearchParams({ cursor })}`) as `/api/${string}`;
}

/** `GET /api/painel/clientes`: uma página de clientes, do último pedido mais recente para o mais antigo. */
export function listarClientes(tokenAcesso: string, cursor?: string): Promise<ListaClientes> {
  return chamarRotaComCorpo(
    { ...rotaListarClientes, caminho: comCursor(rotaListarClientes.caminho, cursor) },
    { tokenAcesso },
  );
}

/** `GET /api/painel/clientes/:clienteId/pedidos`: o cliente e uma página do histórico dele. */
export function listarPedidosCliente(
  tokenAcesso: string,
  clienteId: string,
  cursor?: string,
): Promise<HistoricoPedidosCliente> {
  return chamarRotaComCorpo(
    { ...rotaListarPedidosCliente, caminho: comCursor(rotaListarPedidosCliente.caminho, cursor) },
    { tokenAcesso, parametros: { clienteId } },
  );
}
