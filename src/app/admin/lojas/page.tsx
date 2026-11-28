import type { Metadata } from 'next';

import { TelaLojas } from '@/componentes/admin/lojas/tela-lojas';

export const metadata: Metadata = { title: 'Lojas' };

export default function PaginaLojas() {
  return <TelaLojas />;
}
