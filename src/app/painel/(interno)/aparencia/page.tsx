import type { Metadata } from 'next';

import { TelaAparencia } from '@/componentes/painel/aparencia/tela-aparencia';

export const metadata: Metadata = { title: 'Aparência' };

export default function PaginaAparencia() {
  return <TelaAparencia />;
}
