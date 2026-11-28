import { describe, expect, it } from 'vitest';

import { cupomDoPedido, entradaDaValidacao, totalEstimado } from '@/checkout/cupom';

describe('entradaDaValidacao (RF18)', () => {
  it('leva o código aparado, o subtotal estimado e o WhatsApp válido', () => {
    expect(entradaDaValidacao('  BemVindo ', 3500, '11987654321')).toEqual({
      sucesso: true,
      entrada: { codigo: 'BemVindo', subtotal: 3500, whatsapp: '11987654321' },
    });
  });

  it.each([null, '1198', '119876543210000'])('WhatsApp %j não passa em telefoneSchema: vai null', (whatsapp) => {
    expect(entradaDaValidacao('BEMVINDO', 3500, whatsapp)).toMatchObject({ sucesso: true, entrada: { whatsapp: null } });
  });

  it.each(['', 'ab', 'COM ESPACO', 'ÇÃO123', 'A'.repeat(21)])('o código %j fora do formato é barrado com a mensagem do esquema', (codigo) => {
    expect(entradaDaValidacao(codigo, 3500, null)).toEqual({
      sucesso: false,
      mensagem: 'Código inválido. Use de 3 a 20 letras sem acento ou números, sem espaços.',
    });
  });
});

describe('totalEstimado (seção 5.2)', () => {
  it('é o subtotal menos o desconto mais a taxa', () => {
    expect(totalEstimado({ subtotal: 3500, desconto: 500, taxa: 500 })).toBe(3500);
    expect(totalEstimado({ subtotal: 3500, desconto: 0, taxa: null })).toBe(3500);
  });
});

describe('cupomDoPedido', () => {
  it('sem cupom aplicado vai null', () => {
    expect(cupomDoPedido(null)).toBeNull();
  });

  it('com cupom aplicado leva o código e o desconto que o cliente viu', () => {
    expect(cupomDoPedido({ codigo: 'BEMVINDO', desconto: 500, subtotal: 3500 })).toEqual({ codigo: 'BEMVINDO', descontoEsperado: 500 });
  });
});
