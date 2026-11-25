import type { Metadata } from 'next';

import { TelaEntregadores } from '@/componentes/painel/entregadores/tela-entregadores';

export const metadata: Metadata = { title: 'Entregadores' };

export default function PaginaEntregadores() {
  return <TelaEntregadores />;
}
