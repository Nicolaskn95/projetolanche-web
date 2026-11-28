import type { Metadata } from 'next';

import { TelaCupons } from '@/componentes/painel/cupons/tela-cupons';

export const metadata: Metadata = { title: 'Cupons' };

export default function PaginaCupons() {
  return <TelaCupons />;
}
