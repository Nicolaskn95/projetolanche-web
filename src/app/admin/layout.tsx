import { CascaAdmin } from '@/componentes/admin/casca-admin';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

/** Área do Super Admin (RNF03): sessão exigindo o papel `super_admin`, navegação e saída. */
export default function LayoutAdmin({ children }: LayoutProps<'/admin'>) {
  return (
    <ProvedorSessao>
      <CascaAdmin>{children}</CascaAdmin>
    </ProvedorSessao>
  );
}
