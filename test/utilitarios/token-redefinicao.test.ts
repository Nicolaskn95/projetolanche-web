import { describe, expect, it } from 'vitest';

import { tokenRedefinicaoDoLink } from '@/utilitarios/token-redefinicao';

describe('tokenRedefinicaoDoLink', () => {
  it('aceita o token do link como veio', () => {
    expect(tokenRedefinicaoDoLink('abc-123_XYZ')).toBe('abc-123_XYZ');
  });

  it('aceita o token no tamanho máximo do contrato', () => {
    expect(tokenRedefinicaoDoLink('a'.repeat(200))).toBe('a'.repeat(200));
  });

  it.each([
    ['ausente', undefined],
    ['vazio', ''],
    ['repetido na URL', ['abc', 'def']],
    ['acima do tamanho máximo', 'a'.repeat(201)],
  ])('recusa o token %s', (_caso, valor) => {
    expect(tokenRedefinicaoDoLink(valor)).toBeUndefined();
  });
});
