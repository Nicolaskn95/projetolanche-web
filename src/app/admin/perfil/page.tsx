import type { Metadata } from 'next';

import { PerfilSuperAdmin } from '@/componentes/admin/perfil-super-admin';

export const metadata: Metadata = { title: 'Perfil' };

export default function PaginaPerfil() {
  return <PerfilSuperAdmin />;
}
