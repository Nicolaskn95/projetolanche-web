import type { Metadata } from 'next';

import { TelaLoja } from '@/componentes/painel/loja/tela-loja';

export const metadata: Metadata = { title: 'Sua loja' };

export default function PaginaLoja() {
  return <TelaLoja />;
}
