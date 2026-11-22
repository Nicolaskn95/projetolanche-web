import type { Metadata } from 'next';

import { TelaPagamentos } from '@/componentes/painel/pagamentos/tela-pagamentos';

export const metadata: Metadata = { title: 'Pagamentos' };

export default function PaginaPagamentos() {
  return <TelaPagamentos />;
}
