import type { Metadata } from 'next';

import { TelaWhatsapp } from '@/componentes/painel/whatsapp/tela-whatsapp';

export const metadata: Metadata = { title: 'WhatsApp' };

export default function PaginaWhatsapp() {
  return <TelaWhatsapp />;
}
