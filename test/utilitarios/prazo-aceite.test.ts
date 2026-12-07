import { describe, expect, it } from 'vitest';

import type { FaixasAceite, PedidoPainel } from '@/contratos';
import { minutosDaFaixa, situacaoDoAceite } from '@/utilitarios/prazo-aceite';

import { pedidoPainelNovo } from '../apoio/pedidos';

/* Faixas da coluna Novo (item 14 da rc.3, RF37): proporcionais ao prazo de aceite do pedido. */

const MIN = 60_000;
const INICIO = Date.parse('2026-12-06T12:00:00.000Z');
const faixas: FaixasAceite = { percentualAmarelo: 20, percentualVermelho: 40 };

function pedidoComPrazo(minutos: number): PedidoPainel {
  return {
    ...pedidoPainelNovo,
    prazoAceite: {
      minutos,
      inicioEm: new Date(INICIO).toISOString(),
      limiteEm: new Date(INICIO + minutos * MIN).toISOString(),
    },
  };
}

const situacao = (minutosDoPrazo: number, decorridoMs: number, f: FaixasAceite = faixas) =>
  situacaoDoAceite(pedidoComPrazo(minutosDoPrazo), f, INICIO + decorridoMs);

describe('situacaoDoAceite', () => {
  it.each([
    [5, 1 * MIN - 1, 'normal'],
    [5, 1 * MIN, 'amarelo'],
    [5, 2 * MIN - 1, 'amarelo'],
    [5, 2 * MIN, 'vermelho'],
    [15, 3 * MIN - 1, 'normal'],
    [15, 3 * MIN, 'amarelo'],
    [15, 6 * MIN - 1, 'amarelo'],
    [15, 6 * MIN, 'vermelho'],
    [60, 12 * MIN - 1, 'normal'],
    [60, 12 * MIN, 'amarelo'],
    [60, 24 * MIN - 1, 'amarelo'],
    [60, 24 * MIN, 'vermelho'],
  ] as const)('prazo de %i min, %i ms decorridos: %s', (prazo, decorrido, esperada) => {
    expect(situacao(prazo, decorrido).faixa).toBe(esperada);
  });

  it('usa os percentuais da loja, não valores fixos', () => {
    const outras = { percentualAmarelo: 50, percentualVermelho: 90 };

    expect(situacao(10, 4 * MIN, outras).faixa).toBe('normal');
    expect(situacao(10, 5 * MIN, outras).faixa).toBe('amarelo');
    expect(situacao(10, 9 * MIN, outras).faixa).toBe('vermelho');
  });

  it('amarelo avisa há quantos minutos inteiros espera, arredondando para baixo', () => {
    expect(situacao(15, 3 * MIN).aviso).toBe('Aguardando aceite há 3 min');
    expect(situacao(15, 5 * MIN + 59_000).aviso).toBe('Aguardando aceite há 5 min');
  });

  it('vermelho avisa em quantos minutos cancela, arredondando para cima', () => {
    expect(situacao(15, 6 * MIN).aviso).toBe('Será cancelado automaticamente em 9 min');
    expect(situacao(15, 6 * MIN + 1_000).aviso).toBe('Será cancelado automaticamente em 9 min');
    expect(situacao(15, 14 * MIN + 1_000).aviso).toBe('Será cancelado automaticamente em 1 min');
  });

  it('vermelho nunca avisa menos de 1 minuto, nem depois do limite', () => {
    expect(situacao(15, 15 * MIN).aviso).toBe('Será cancelado automaticamente em 1 min');
    expect(situacao(15, 20 * MIN).aviso).toBe('Será cancelado automaticamente em 1 min');
  });

  it('normal não tem aviso', () => {
    expect(situacao(15, 0)).toEqual({ faixa: 'normal', aviso: null });
  });

  it('pedido sem prazoAceite (anterior à rc.3) fica normal', () => {
    expect(situacaoDoAceite(pedidoPainelNovo, faixas, INICIO + 99 * MIN)).toEqual({ faixa: 'normal', aviso: null });
  });

  it('só o pedido em novo tem faixa', () => {
    const emPreparo = { ...pedidoComPrazo(15), status: 'em_preparo' } as const;

    expect(situacaoDoAceite(emPreparo, faixas, INICIO + 14 * MIN)).toEqual({ faixa: 'normal', aviso: null });
  });
});

describe('minutosDaFaixa', () => {
  it.each([
    [15, 20, '3'],
    [15, 40, '6'],
    [7, 20, '1,4'],
    [60, 99, '59,4'],
    [5, 0, '0'],
  ])('prazo de %i min a %i%% começa aos %s min', (prazo, percentual, esperado) => {
    expect(minutosDaFaixa(prazo, percentual)).toBe(esperado);
  });
});
