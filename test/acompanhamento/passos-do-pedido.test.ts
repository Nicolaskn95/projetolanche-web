import { describe, expect, it } from 'vitest';

import { passosDoPedido } from '@/acompanhamento/passos-do-pedido';

function situacoes(passos: ReturnType<typeof passosDoPedido>) {
  return passos?.map(({ rotulo, situacao }) => `${rotulo}: ${situacao}`);
}

describe('passosDoPedido', () => {
  it('no Delivery, o caminho termina em Saiu para Entrega e Concluído, com o status atual marcado', () => {
    expect(situacoes(passosDoPedido('em_preparo', 'delivery'))).toEqual([
      'Novo: feito',
      'Confirmado: feito',
      'Em Preparo: atual',
      'Saiu para Entrega: a_fazer',
      'Concluído: a_fazer',
    ]);
  });

  it('na Retirada, o caminho passa por Pronto para Retirada', () => {
    expect(situacoes(passosDoPedido('novo', 'retirada'))).toEqual([
      'Novo: atual',
      'Confirmado: a_fazer',
      'Em Preparo: a_fazer',
      'Pronto para Retirada: a_fazer',
      'Concluído: a_fazer',
    ]);
  });

  it('no Concluído, todos os passos anteriores estão feitos', () => {
    expect(situacoes(passosDoPedido('concluido', 'retirada'))?.at(-1)).toBe('Concluído: atual');
    expect(situacoes(passosDoPedido('concluido', 'retirada'))?.at(-2)).toBe('Pronto para Retirada: feito');
  });

  it.each(['aguardando_pagamento', 'recusado', 'cancelado'] as const)('%s não tem caminho de passos', (status) => {
    expect(passosDoPedido(status, 'delivery')).toBeNull();
  });
});
