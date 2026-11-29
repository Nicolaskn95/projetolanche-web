import type { Metadata } from 'next';

import { TelaPix } from '@/componentes/admin/pix/tela-pix';

export const metadata: Metadata = { title: 'PIX' };

export default function PaginaPix() {
  return <TelaPix />;
}
