import type { Metadata } from 'next';

import { TelaPlanos } from '@/componentes/admin/planos/tela-planos';

export const metadata: Metadata = { title: 'Planos' };

export default function PaginaPlanos() {
  return <TelaPlanos />;
}
