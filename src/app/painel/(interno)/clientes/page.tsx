import type { Metadata } from 'next';

import { TelaClientes } from '@/componentes/painel/clientes/tela-clientes';

export const metadata: Metadata = { title: 'Clientes' };

export default function PaginaClientes() {
  return <TelaClientes />;
}
