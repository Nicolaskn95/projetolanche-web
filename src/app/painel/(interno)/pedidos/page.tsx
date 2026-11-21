import type { Metadata } from 'next';

import { TelaPedidos } from '@/componentes/painel/pedidos/tela-pedidos';

export const metadata: Metadata = { title: 'Pedidos' };

export default function PaginaPedidos() {
  return <TelaPedidos />;
}
