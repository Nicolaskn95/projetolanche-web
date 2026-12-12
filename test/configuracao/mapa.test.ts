import { describe, expect, it, vi } from 'vitest';

import { configuracaoDoMapa } from '@/configuracao/mapa';

describe('configuração do mapa', () => {
  it('lê o modelo de URL e a atribuição das variáveis NEXT_PUBLIC_MAPA_*', () => {
    vi.stubEnv('NEXT_PUBLIC_MAPA_URL_TILES', 'https://tiles.exemplo.test/{z}/{x}/{y}.png');
    vi.stubEnv('NEXT_PUBLIC_MAPA_ATRIBUICAO', '© Provedor de teste');

    expect(configuracaoDoMapa()).toEqual({
      urlTiles: 'https://tiles.exemplo.test/{z}/{x}/{y}.png',
      atribuicao: '© Provedor de teste',
    });
  });
});
