import type { Metadata } from 'next';

import { TelaAssinatura } from '@/componentes/painel/assinatura/tela-assinatura';

export const metadata: Metadata = { title: 'Assinatura' };

export default function PaginaAssinatura() {
  return <TelaAssinatura />;
}
