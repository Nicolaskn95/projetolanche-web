import { describe, expect, it } from 'vitest';

import { padroesImagensRemotas } from '@/utilitarios/imagens-remotas';

describe('padroesImagensRemotas', () => {
  it('libera as imagens sob a URL pública do armazenamento', () => {
    expect(padroesImagensRemotas('http://localhost:9000/projetolanche')).toEqual([
      new URL('http://localhost:9000/projetolanche/**'),
    ]);
  });

  it('não duplica a barra quando a URL termina com ela', () => {
    expect(padroesImagensRemotas('https://imagens.exemplo.com/')).toEqual([
      new URL('https://imagens.exemplo.com/**'),
    ]);
  });

  it('sem a variável configurada não libera nenhum host', () => {
    expect(padroesImagensRemotas(undefined)).toEqual([]);
    expect(padroesImagensRemotas('')).toEqual([]);
  });
});
