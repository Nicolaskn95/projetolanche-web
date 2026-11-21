import { describe, expect, it } from 'vitest';

import { PAGAMENTO_INICIAL, pagamentoEscolhido } from '@/checkout/pagamento';

describe('pagamentoEscolhido (RF06, seção 5.3)', () => {
  it('sem forma escolhida, pede a escolha', () => {
    expect(pagamentoEscolhido(PAGAMENTO_INICIAL)).toEqual({
      sucesso: false,
      erros: { campos: { forma: 'Escolha a forma de pagamento.' } },
    });
  });

  it('Cartão na Entrega não pede nada, nem com troco digitado antes', () => {
    expect(pagamentoEscolhido({ forma: 'cartao_entrega', trocoPara: '50' })).toEqual({
      sucesso: true,
      pagamento: { forma: 'cartao_entrega' },
    });
  });

  it('Dinheiro sem troco vai com trocoPara nulo', () => {
    expect(pagamentoEscolhido({ forma: 'dinheiro', trocoPara: '' })).toEqual({
      sucesso: true,
      pagamento: { forma: 'dinheiro', trocoPara: null },
    });
  });

  it('Dinheiro com troco digitado em reais vai em centavos', () => {
    expect(pagamentoEscolhido({ forma: 'dinheiro', trocoPara: '50,5' })).toEqual({
      sucesso: true,
      pagamento: { forma: 'dinheiro', trocoPara: 5050 },
    });
  });

  it('troco zero é recusado pelo contrato, no campo do troco', () => {
    expect(pagamentoEscolhido({ forma: 'dinheiro', trocoPara: '0,00' })).toEqual({
      sucesso: false,
      erros: { campos: { trocoPara: 'Informe para quanto precisa de troco.' } },
    });
  });
});
