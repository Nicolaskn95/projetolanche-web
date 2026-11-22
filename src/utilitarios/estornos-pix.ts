/*
 * O resultado do estorno de PIX no painel (RF26, E3-5 (b), seção 11.19): quais pedidos entram na
 * lista "Estornos de hoje" e quando o lojista recebe aviso. A situação do estorno é do servidor.
 */
import {
  type ListaEstornosPix,
  type PedidoPainel,
  ROTULOS_PROVEDOR_PIX,
  ROTULOS_SITUACAO_PAGAMENTO_PIX,
  type SituacaoPagamentoPix,
} from '@/contratos';

type SituacaoDeEstorno = Extract<SituacaoPagamentoPix, 'estorno_pendente' | 'estornado' | 'estorno_falhou'>;

const SITUACOES_DE_ESTORNO: readonly SituacaoPagamentoPix[] = ['estorno_pendente', 'estornado', 'estorno_falhou'];

/** A situação do estorno do pedido, ou `null` quando ele não é recusado ou cancelado com estorno (PIX sem pagamento não tem). */
function situacaoDoEstorno({ status, pagamento }: PedidoPainel): SituacaoDeEstorno | null {
  const situacao = pagamento.pix?.situacao;
  const encerrado = status === 'recusado' || status === 'cancelado';
  return encerrado && situacao !== undefined && SITUACOES_DE_ESTORNO.includes(situacao)
    ? (situacao as SituacaoDeEstorno)
    : null;
}

/**
 * A lista de estornos com a versão mais nova de um pedido: troca a linha pelo `id` ou, se for novo,
 * põe no topo (o mais recente primeiro). Pedido sem estorno deixa a mesma lista.
 */
export function comEstornoAtual(lista: ListaEstornosPix, pedido: PedidoPainel): ListaEstornosPix {
  if (situacaoDoEstorno(pedido) === null) {
    return lista;
  }
  if (!lista.pedidos.some(({ id }) => id === pedido.id)) {
    return { pedidos: [pedido, ...lista.pedidos] };
  }
  return { pedidos: lista.pedidos.map((atual) => (atual.id === pedido.id ? pedido : atual)) };
}

/** O rótulo da situação do estorno ("Estornado"), ou texto vazio para pedido sem estorno. */
export function rotuloDoEstorno(pedido: PedidoPainel): string {
  const situacao = situacaoDoEstorno(pedido);
  return situacao === null ? '' : ROTULOS_SITUACAO_PAGAMENTO_PIX[situacao];
}

/** O nome do provedor que pagou o pedido; só se pede de pedido com estorno, que sempre tem PIX. */
function provedorDoPedido({ pagamento }: PedidoPainel): string {
  return pagamento.pix === null ? '' : ROTULOS_PROVEDOR_PIX[pagamento.pix.provedor];
}

/** O que o lojista faz quando o estorno não foi realizado. */
export function orientacaoDoEstorno(pedido: PedidoPainel): string | null {
  return situacaoDoEstorno(pedido) === 'estorno_falhou'
    ? `Devolva o valor pela sua conta no ${provedorDoPedido(pedido)}.`
    : null;
}

/** O aviso do resultado do estorno: só quando terminou (`estornado`) ou falhou (`estorno_falhou`). */
export function avisoDoEstorno(pedido: PedidoPainel): string | null {
  const orientacao = orientacaoDoEstorno(pedido);
  if (orientacao !== null) {
    return `Estorno do pedido #${pedido.numero} não realizado: ${orientacao.charAt(0).toLowerCase()}${orientacao.slice(1)}`;
  }
  return situacaoDoEstorno(pedido) === 'estornado' ? `Estorno do pedido #${pedido.numero} concluído.` : null;
}
