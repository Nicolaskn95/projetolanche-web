import { describe, expect, it } from 'vitest';

import manifest from '@/app/manifest';

describe('manifest do PagMenu', () => {
  it('tem o nome, a cor grafite e os ícones de 192 e 512 px', () => {
    const dados = manifest();

    expect(dados.name).toBe('PagMenu');
    expect(dados.theme_color).toBe('#111827');
    expect(dados.icons?.map((icone) => [icone.src, icone.sizes])).toEqual([
      ['/marca/pagmenu-icone-192.png', '192x192'],
      ['/marca/pagmenu-icone-512.png', '512x512'],
    ]);
  });
});
