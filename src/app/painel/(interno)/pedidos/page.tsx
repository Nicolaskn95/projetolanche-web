import type { Metadata } from 'next';

import { TelaPedidos } from '@/componentes/painel/pedidos/tela-pedidos';

export const metadata: Metadata = { title: 'Pedidos' };

export default async function PaginaPedidos({ searchParams }: PageProps<'/painel/pedidos'>) {
  const { pedido } = await searchParams;
  return <TelaPedidos pedidoAbrir={typeof pedido === 'string' ? pedido : undefined} />;
}
