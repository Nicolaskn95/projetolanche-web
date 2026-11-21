import { ROTULOS_STATUS_PEDIDO, type StatusPedido, type TipoEntrega } from '@/contratos';

/*
 * O caminho de um pedido que segue até o fim, na ordem da seção 5.1, para o cliente ver de
 * relance onde o pedido está (RF17). Só mostra: quem decide as transições é o servidor.
 */

export type SituacaoPasso = 'feito' | 'atual' | 'a_fazer';

export interface PassoPedido {
  readonly status: StatusPedido;
  readonly rotulo: string;
  readonly situacao: SituacaoPasso;
}

/** O passo entre Em Preparo e Concluído depende do tipo do pedido (seção 5.1). */
const PASSO_DE_SAIDA = {
  delivery: 'saiu_para_entrega',
  retirada: 'pronto_para_retirada',
} as const satisfies Record<TipoEntrega, StatusPedido>;

function situacaoDoPasso(indice: number, indiceAtual: number): SituacaoPasso {
  if (indice < indiceAtual) return 'feito';
  return indice === indiceAtual ? 'atual' : 'a_fazer';
}

/**
 * Os passos do pedido, com o status atual marcado. `null` quando o status não está no caminho:
 * Aguardando Pagamento (antes dele), Recusado e Cancelado (fora dele).
 */
export function passosDoPedido(status: StatusPedido, tipo: TipoEntrega): readonly PassoPedido[] | null {
  const caminho: readonly StatusPedido[] = ['novo', 'confirmado', 'em_preparo', PASSO_DE_SAIDA[tipo], 'concluido'];
  const indiceAtual = caminho.indexOf(status);
  if (indiceAtual === -1) {
    return null;
  }
  return caminho.map((passo, indice) => ({
    status: passo,
    rotulo: ROTULOS_STATUS_PEDIDO[passo],
    situacao: situacaoDoPasso(indice, indiceAtual),
  }));
}
