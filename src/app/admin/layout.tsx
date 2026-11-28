import { AreaAdmin } from '@/componentes/admin/casca-admin';

/** Área do Super Admin (RNF03): sessão exigindo o papel `super_admin`, navegação e saída. */
export default function LayoutAdmin({ children }: LayoutProps<'/admin'>) {
  return <AreaAdmin>{children}</AreaAdmin>;
}
