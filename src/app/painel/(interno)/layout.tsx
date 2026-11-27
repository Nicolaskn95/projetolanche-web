import { CascaPainel } from '@/componentes/painel/casca-painel';
import { ProvedorSessao } from '@/sessao/provedor-sessao';
import { ProvedorTempoRealPainel } from '@/tempo-real/provedor-tempo-real-painel';

/** Telas com sessão de lojista (seção 3.1): sessão, canal `/painel`, navegação, saída e redirecionamento. */
export default function LayoutInterno({ children }: LayoutProps<'/painel'>) {
  return (
    <ProvedorSessao>
      <ProvedorTempoRealPainel>
        <CascaPainel>{children}</CascaPainel>
      </ProvedorTempoRealPainel>
    </ProvedorSessao>
  );
}
