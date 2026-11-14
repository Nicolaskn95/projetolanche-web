import { CascaPainel } from '@/componentes/painel/casca-painel';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

/** Telas com sessão de lojista (seção 3.1): sessão, navegação, saída e redirecionamento. */
export default function LayoutInterno({ children }: LayoutProps<'/painel'>) {
  return (
    <ProvedorSessao>
      <CascaPainel>{children}</CascaPainel>
    </ProvedorSessao>
  );
}
