import type { Metadata } from 'next';

import { TelaEntrega } from '@/componentes/painel/entrega/tela-entrega';

export const metadata: Metadata = { title: 'Entrega' };

export default function PaginaEntrega() {
  return <TelaEntrega />;
}
