import { CascaPainel } from '@/componentes/painel/casca-painel';
import { ProvedorSituacaoLoja } from '@/componentes/painel/situacao-loja';
import { ProvedorSessao } from '@/sessao/provedor-sessao';
import { ProvedorPedidosNovos } from '@/tempo-real/provedor-pedidos-novos';
import { ProvedorSom } from '@/tempo-real/provedor-som';
import { ProvedorTempoRealPainel } from '@/tempo-real/provedor-tempo-real-painel';

/** Telas com sessão de lojista (seção 3.1): sessão, canal `/painel`, som e contagem de pedidos novos, navegação, saída e redirecionamento. */
export default function LayoutInterno({ children }: LayoutProps<'/painel'>) {
  return (
    <ProvedorSessao>
      <ProvedorTempoRealPainel>
        <ProvedorSom>
          <ProvedorPedidosNovos>
            <ProvedorSituacaoLoja>
              <CascaPainel>{children}</CascaPainel>
            </ProvedorSituacaoLoja>
          </ProvedorPedidosNovos>
        </ProvedorSom>
      </ProvedorTempoRealPainel>
    </ProvedorSessao>
  );
}
