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

/** Simula o `<canvas>` usado no recorte do logo (2D + `toBlob`). */
export function simularCanvasRecorte(
  blob: Blob | null = new Blob(['png'], { type: 'image/png' }),
  comContexto = true,
) {
  const drawImage = vi.fn();
  const toBlob = vi.fn((callback: BlobCallback) => callback(blob));
  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => (comContexto ? { drawImage } : null)),
    toBlob,
  } as unknown as HTMLCanvasElement;
  const criarOriginal = document.createElement.bind(document);
  vi.spyOn(document, 'createElement').mockImplementation((tag: string) =>
    tag === 'canvas' ? canvas : criarOriginal(tag),
  );
  return { canvas, drawImage, toBlob };
}
