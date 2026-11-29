import { describe, expect, it } from 'vitest';

import configuracao from '../../next.config';

describe('next.config (RNF12)', () => {
  it('gera a saida standalone para a imagem Docker', () => {
    expect(configuracao.output).toBe('standalone');
  });
});
