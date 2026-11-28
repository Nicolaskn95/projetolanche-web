import type { Metadata } from 'next';

import { InicioAdmin } from '@/componentes/admin/inicio-admin';

export const metadata: Metadata = { title: 'Administração' };

export default function PaginaInicioAdmin() {
  return <InicioAdmin />;
}
