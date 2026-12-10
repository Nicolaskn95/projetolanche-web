import { CascaPainel } from '@/componentes/painel/casca-painel';
import { ProvedorLojaDoPainel } from '@/componentes/painel/loja-do-painel';
import { ProvedorSituacaoLoja } from '@/componentes/painel/situacao-loja';
import { ProvedorSessao } from '@/sessao/provedor-sessao';
import { ProvedorPedidosNovos } from '@/tempo-real/provedor-pedidos-novos';
import { ProvedorTempoRealPainel } from '@/tempo-real/provedor-tempo-real-painel';

/** Telas com sessão de lojista (seção 3.1): sessão, canal `/painel`, contagem de pedidos novos, navegação, saída e redirecionamento. */
export default function LayoutInterno({ children }: LayoutProps<'/painel'>) {
  return (
    <ProvedorSessao>
      <ProvedorTempoRealPainel>
          <ProvedorPedidosNovos>
            <ProvedorSituacaoLoja>
              <ProvedorLojaDoPainel>
                <CascaPainel>{children}</CascaPainel>
              </ProvedorLojaDoPainel>
            </ProvedorSituacaoLoja>
          </ProvedorPedidosNovos>
      </ProvedorTempoRealPainel>
    </ProvedorSessao>
  );
}
