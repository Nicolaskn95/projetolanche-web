/*
 * O Kanban de pedidos (RF09, seção 5.1) como a tela mostra. A máquina de estados é do servidor:
 * aqui só se agrupa pelas colunas do contrato e se escreve o pedido para ler de relance.
 */
import {
  type AcoesPedidoPainel,
  avancarStatusPedidoEntradaSchema,
  type AvancarStatusPedidoEntrada,
  COLUNAS_KANBAN,
  type EnderecoEntrega,
  type FormaPagamento,
  type ListaPedidosPainel,
  type PagamentoPedido,
  type PedidoPainel,
  ROTULOS_PROVEDOR_PIX,
} from '@/contratos';
import { formatarCentavos } from '@/utilitarios/dinheiro';

export type ColunaKanban = (typeof COLUNAS_KANBAN)[number];

export interface ColunaComPedidos {
  readonly id: ColunaKanban['id'];
  readonly titulo: ColunaKanban['titulo'];
  readonly pedidos: readonly PedidoPainel[];
}

/**
 * Os pedidos em cada coluna de `COLUNAS_KANBAN`, na ordem das colunas e, dentro delas, na ordem
 * recebida (`criadoEm` crescente). Status sem coluna (recusado, cancelado, aguardando pagamento)
 * não aparecem: é assim que um pedido recusado ou cancelado sai do Kanban.
 */
export function colunasDoKanban(pedidos: readonly PedidoPainel[]): readonly ColunaComPedidos[] {
  return COLUNAS_KANBAN.map(({ id, titulo, status }) => ({
    id,
    titulo,
    pedidos: pedidos.filter((pedido) => (status as readonly string[]).includes(pedido.status)),
  }));
}

/**
 * A lista com a versão mais nova de um pedido: a que a API devolveu depois de uma ação ou a que
 * chegou pelo tempo real. O pedido que a lista ainda não tem (acabou de chegar) vai para o fim,
 * que é o lugar dele na ordem de `criadoEm`.
 */
export function comPedidoAtual(lista: ListaPedidosPainel, atual: PedidoPainel): ListaPedidosPainel {
  if (!lista.pedidos.some((pedido) => pedido.id === atual.id)) {
    return { pedidos: [...lista.pedidos, atual] };
  }
  return { pedidos: lista.pedidos.map((pedido) => (pedido.id === atual.id ? atual : pedido)) };
}

/**
 * O corpo de `rotaAvancarStatusPedido` a partir de `acoes.proximoStatus`, ou `null` quando não há
 * avanço: sem próximo status, ou com um que não é destino de avanço (recusa e cancelamento têm
 * rotas próprias). A tela só mostra o botão de avançar com o corpo pronto.
 */
export function entradaDoAvanco({ proximoStatus }: AcoesPedidoPainel): AvancarStatusPedidoEntrada | null {
  const resultado = avancarStatusPedidoEntradaSchema.safeParse({ status: proximoStatus });
  return resultado.success ? resultado.data : null;
}

/**
 * No Delivery com próximo status `saiu_para_entrega`, avançar abre a escolha do entregador (RF28).
 * Todos os outros avanços (inclusive `pronto_para_retirada` na Retirada) seguem direto sem escolha.
 */
export function exigeEscolhaDeEntregador(pedido: Pick<PedidoPainel, 'tipo' | 'acoes'>): boolean {
  return pedido.tipo === 'delivery' && pedido.acoes.proximoStatus === 'saiu_para_entrega';
}

/** Rua, número e, se houver, complemento: "Avenida Paulista, 1000, Apto 12". */
export function ruaDoEndereco({ logradouro, numero, complemento }: EnderecoEntrega): string {
  return [logradouro, numero, complemento].filter((parte) => parte !== null).join(', ');
}

const NOME_FORMA: Record<FormaPagamento, string> = {
  dinheiro: 'Dinheiro',
  cartao_entrega: 'Cartão na entrega',
  pix: 'PIX Online',
};

/**
 * A forma de pagamento e, no Dinheiro, o "troco para" e o troco a levar, que o servidor calcula (`trocoPara - total`,
 * seção 5.3): `troco` é `null` quando a forma não tem troco.
 */
export function pagamentoParaLer({ forma, trocoPara, troco, pix }: PagamentoPedido) {
  const nome = pix?.situacao === 'aprovado' ? `PIX pago · ${ROTULOS_PROVEDOR_PIX[pix.provedor]}` : NOME_FORMA[forma];
  if (forma !== 'dinheiro') {
    return { forma: nome, trocoPara: null, troco: null };
  }
  return {
    forma: nome,
    trocoPara: trocoPara === null ? null : `Troco para ${formatarCentavos(trocoPara)}`,
    troco: troco === null ? 'Sem troco' : `Levar ${formatarCentavos(troco)} de troco`,
  };
}

/** Pedido com PIX já pago: recusar ou cancelar gera estorno integral (RF26, seção 5.4). */
export function temPixPago({ pagamento }: Pick<PedidoPainel, 'pagamento'>): boolean {
  return pagamento.pix?.situacao === 'aprovado';
}

/**
 * O que a tela anuncia depois de recusar ou cancelar: com o estorno solicitado (`estorno_pendente`,
 * RF26) diz isso; sem PIX, só o desfecho.
 */
export function anuncioDoEncerramento(
  { numero, pagamento }: Pick<PedidoPainel, 'numero' | 'pagamento'>,
  palavra: 'recusado' | 'cancelado',
): string {
  return pagamento.pix?.situacao === 'estorno_pendente'
    ? `Pedido ${palavra}. Estorno solicitado.`
    : `Pedido #${numero} foi ${palavra}.`;
}
