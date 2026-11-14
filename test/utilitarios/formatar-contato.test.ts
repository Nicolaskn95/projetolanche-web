import { describe, expect, it } from 'vitest';

import { formatarCep, formatarTelefone, somenteDigitos } from '@/utilitarios/formatar-contato';

describe('somenteDigitos', () => {
  it('tira tudo que não é dígito', () => {
    expect(somenteDigitos(' (11) 98765-4321 ')).toBe('11987654321');
    expect(somenteDigitos('01310-100')).toBe('01310100');
    expect(somenteDigitos('')).toBe('');
  });
});

describe('formatarTelefone', () => {
  it('formata celular com 11 dígitos', () => {
    expect(formatarTelefone('11987654321')).toBe('(11) 98765-4321');
  });

  it('formata fixo com 10 dígitos', () => {
    expect(formatarTelefone('1134567890')).toBe('(11) 3456-7890');
  });

  it.each(['', '119876', '119876543210'])('deixa como está o que não é telefone: %j', (texto) => {
    expect(formatarTelefone(texto)).toBe(texto);
  });
});

describe('formatarCep', () => {
  it('formata os 8 dígitos', () => {
    expect(formatarCep('01310100')).toBe('01310-100');
  });

  it.each(['', '0131010', '013101000'])('deixa como está o que não é CEP: %j', (texto) => {
    expect(formatarCep(texto)).toBe(texto);
  });
});
