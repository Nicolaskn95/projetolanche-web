/*
 * As faixas da coluna Novo (item 14 da rc.3, RF37): quanto do prazo de aceite do pedido já passou.
 * O cancelamento é sempre do servidor (seção 5.7); aqui só se decide como o cartão aparece.
 */
import type { FaixasAceite, PedidoPainel } from '@/contratos';

const MS_POR_MINUTO = 60_000;

export type FaixaDeAceite = 'normal' | 'amarelo' | 'vermelho';

export interface SituacaoDoAceite {
  readonly faixa: FaixaDeAceite;
  /** O texto do cartão (a faixa não depende só da cor); `null` na faixa normal. */
  readonly aviso: string | null;
}

const NORMAL: SituacaoDoAceite = { faixa: 'normal', aviso: null };

/**
 * A faixa do pedido no instante `agora` (ms); só o pedido em `novo` tem faixa. Sem `prazoAceite`
 * (pedido anterior à rc.3) o cartão é normal. Comparação em inteiros: o limite exato já conta como a faixa seguinte.
 */
export function situacaoDoAceite(
  { status, prazoAceite }: Pick<PedidoPainel, 'status' | 'prazoAceite'>,
  { percentualAmarelo, percentualVermelho }: FaixasAceite,
  agora: number,
): SituacaoDoAceite {
  if (status !== 'novo' || prazoAceite === null) {
    return NORMAL;
  }
  const inicio = Date.parse(prazoAceite.inicioEm);
  const limite = Date.parse(prazoAceite.limiteEm);
  const decorrido = (agora - inicio) * 100;
  const total = limite - inicio;
  if (decorrido >= percentualVermelho * total) {
    const faltam = Math.max(1, Math.ceil((limite - agora) / MS_POR_MINUTO));
    return { faixa: 'vermelho', aviso: `Será cancelado automaticamente em ${faltam} min` };
  }
  if (decorrido >= percentualAmarelo * total) {
    const passaram = Math.floor((agora - inicio) / MS_POR_MINUTO);
    return { faixa: 'amarelo', aviso: `Aguardando aceite há ${passaram} min` };
  }
  return NORMAL;
}

/** Quando a faixa começa, em minutos para o prazo da loja, com até uma casa (vírgula): 15 min a 20% = "3". */
export function minutosDaFaixa(prazoMinutos: number, percentual: number): string {
  const minutos = Math.round((prazoMinutos * percentual) / 10) / 10;
  return minutos.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}
