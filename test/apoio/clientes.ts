import type { ClientePainel, HistoricoPedidosCliente, ListaClientes } from '@/contratos';

/** Clientes no formato de `clientePainelSchema`, do último pedido mais recente para o mais antigo. */
export const clienteMaria: ClientePainel = {
  id: 'a1b2c3d4e5f6a7b8c9d0e1f2',
  nome: 'Maria Souza',
  whatsapp: '11987654321',
  totalPedidos: 5,
  // 21/11/2026 00:30 em São Paulo; em UTC já é o dia 21.
  ultimoPedidoEm: '2026-11-21T03:30:00.000Z',
};

export const clienteJoao: ClientePainel = {
  id: 'a2b2c3d4e5f6a7b8c9d0e1f2',
  nome: 'João Lima',
  whatsapp: '1134567890',
  totalPedidos: 1,
  ultimoPedidoEm: '2026-11-10T15:00:00.000Z',
};

export const CURSOR_CLIENTES = 'cursor-clientes_2';

export const listaClientes: ListaClientes = { clientes: [clienteMaria, clienteJoao], proximoCursor: null };

export const historicoMaria: HistoricoPedidosCliente = {
  cliente: clienteMaria,
  pedidos: [
    { id: 'f1b2c3d4e5f6a7b8c9d0e1f2', numero: 12, criadoEm: '2026-11-21T03:30:00.000Z', status: 'em_preparo', tipo: 'delivery', total: 4550 },
    { id: 'f2b2c3d4e5f6a7b8c9d0e1f2', numero: 9, criadoEm: '2026-11-15T21:05:00.000Z', status: 'concluido', tipo: 'retirada', total: 2800 },
  ],
  proximoCursor: null,
};
