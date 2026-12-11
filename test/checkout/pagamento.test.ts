import { describe, expect, it } from 'vitest';

import { PAGAMENTO_INICIAL, pagamentoEscolhido } from '@/checkout/pagamento';

import { gerarCpfValido } from '../apoio/cpf';

describe('pagamentoEscolhido (RF06, seção 5.3)', () => {
  it('sem forma escolhida, pede a escolha', () => {
    expect(pagamentoEscolhido(PAGAMENTO_INICIAL)).toEqual({
      sucesso: false,
      erros: { campos: { forma: 'Escolha a forma de pagamento.' } },
    });
  });

  it('Cartão na Entrega não pede nada, nem com troco digitado antes', () => {
    expect(pagamentoEscolhido({ forma: 'cartao_entrega', trocoPara: '50', cpf: '' })).toEqual({
      sucesso: true,
      pagamento: { forma: 'cartao_entrega' },
    });
  });

  it('Dinheiro sem troco vai com trocoPara nulo', () => {
    expect(pagamentoEscolhido({ forma: 'dinheiro', trocoPara: '', cpf: '' })).toEqual({
      sucesso: true,
      pagamento: { forma: 'dinheiro', trocoPara: null },
    });
  });

  it('Dinheiro com troco digitado em reais vai em centavos', () => {
    expect(pagamentoEscolhido({ forma: 'dinheiro', trocoPara: '50,5', cpf: '' })).toEqual({
      sucesso: true,
      pagamento: { forma: 'dinheiro', trocoPara: 5050 },
    });
  });

  it('troco zero é recusado pelo contrato, no campo do troco', () => {
    expect(pagamentoEscolhido({ forma: 'dinheiro', trocoPara: '0,00', cpf: '' })).toEqual({
      sucesso: false,
      erros: { campos: { trocoPara: 'Informe para quanto precisa de troco.' } },
    });
  });

  describe('CPF do PIX (R5-5)', () => {
    const cpf = gerarCpfValido();
    const mascarado = `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`;

    it('com a loja exigindo o CPF, o PIX vai com os 11 dígitos, sem máscara', () => {
      expect(pagamentoEscolhido({ forma: 'pix', trocoPara: '', cpf: mascarado }, true)).toEqual({
        sucesso: true,
        pagamento: { forma: 'pix', cpf },
      });
    });

    it('CPF vazio ou incompleto não passa e a mensagem do contrato fica no campo', () => {
      const esperado = { sucesso: false, erros: { campos: { cpf: 'Informe os 11 números do CPF.' } } };
      expect(pagamentoEscolhido({ forma: 'pix', trocoPara: '', cpf: '' }, true)).toEqual(esperado);
      expect(pagamentoEscolhido({ forma: 'pix', trocoPara: '', cpf: '123.456' }, true)).toEqual(esperado);
    });

    it('CPF com dígito verificador errado não passa', () => {
      const errado = `${cpf.slice(0, 10)}${(Number(cpf[10]) + 1) % 10}`;
      expect(pagamentoEscolhido({ forma: 'pix', trocoPara: '', cpf: errado }, true)).toMatchObject({ sucesso: false, erros: { campos: { cpf: expect.any(String) } } });
    });

    it('sem a exigência, o PIX vai sem CPF, mesmo com um digitado antes', () => {
      expect(pagamentoEscolhido({ forma: 'pix', trocoPara: '', cpf: mascarado })).toEqual({ sucesso: true, pagamento: { forma: 'pix' } });
    });

    it('Dinheiro e Cartão não levam CPF, mesmo com a exigência', () => {
      expect(pagamentoEscolhido({ forma: 'cartao_entrega', trocoPara: '', cpf: mascarado }, true)).toEqual({ sucesso: true, pagamento: { forma: 'cartao_entrega' } });
      expect(pagamentoEscolhido({ forma: 'dinheiro', trocoPara: '', cpf: mascarado }, true)).toEqual({ sucesso: true, pagamento: { forma: 'dinheiro', trocoPara: null } });
    });
  });
});
