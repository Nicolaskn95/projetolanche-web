import type { Metadata } from 'next';

import { InicioPainel } from '@/componentes/painel/inicio-painel';

export const metadata: Metadata = { title: 'Painel' };

export default function PaginaInicioPainel() {
  return <InicioPainel />;
}
