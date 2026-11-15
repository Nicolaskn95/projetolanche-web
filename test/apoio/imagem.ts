import { vi } from 'vitest';

/**
 * Simula `createImageBitmap` como o navegador real: o bitmap tem as dimensões dadas até ser
 * fechado e, depois de `close()`, mede 0 x 0 (conferido no Chrome). Devolve o `close` para
 * conferir que a imagem foi liberada.
 */
export function simularLeituraImagem(largura: number, altura: number) {
  const fechar = vi.fn(function (this: { width: number; height: number }) {
    this.width = 0;
    this.height = 0;
  });
  vi.stubGlobal(
    'createImageBitmap',
    vi.fn(async () => ({ width: largura, height: altura, close: fechar })),
  );
  return fechar;
}
