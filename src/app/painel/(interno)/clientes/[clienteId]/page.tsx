import type { Metadata } from 'next';

import { TelaHistoricoCliente } from '@/componentes/painel/clientes/tela-historico-cliente';

export const metadata: Metadata = { title: 'Histórico do cliente' };

export default async function PaginaHistoricoCliente({ params }: PageProps<'/painel/clientes/[clienteId]'>) {
  const { clienteId } = await params;
  return <TelaHistoricoCliente clienteId={clienteId} />;
}
