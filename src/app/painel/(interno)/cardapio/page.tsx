import type { Metadata } from 'next';

import { TelaCardapio } from '@/componentes/painel/cardapio/tela-cardapio';

export const metadata: Metadata = { title: 'Cardápio' };

export default function PaginaCardapio() {
  return <TelaCardapio />;
}
