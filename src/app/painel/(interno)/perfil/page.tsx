import type { Metadata } from 'next';

import { PerfilLojista } from '@/componentes/painel/perfil-lojista';

export const metadata: Metadata = { title: 'Perfil' };

export default function PaginaPerfil() {
  return <PerfilLojista />;
}
