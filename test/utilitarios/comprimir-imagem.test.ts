import imageCompression from 'browser-image-compression';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LARGURA_MAXIMA_IMAGEM_PX, TAMANHO_MAXIMO_IMAGEM_BYTES } from '@/contratos';
import {
  comprimirImagem,
  ErroLeituraImagem,
  ladoMaximoParaLargura,
  problemaDaImagem,
} from '@/utilitarios/comprimir-imagem';

import { simularLeituraImagem } from '../apoio/imagem';

vi.mock('browser-image-compression', () => ({ default: vi.fn() }));

const comprimirSimulado = vi.mocked(imageCompression);

function arquivo(nome: string, tipo: string, tamanho = 10) {
  return new File([new Uint8Array(tamanho)], nome, { type: tipo });
}


describe('problemaDaImagem', () => {
  it.each(['image/jpeg', 'image/png', 'image/webp'])('aceita %s', (tipo) => {
    expect(problemaDaImagem(arquivo('foto', tipo))).toBeUndefined();
  });

  it('recusa formato fora de JPEG, PNG e WebP', () => {
    expect(problemaDaImagem(arquivo('anim.gif', 'image/gif'))).toBe(
      'Use uma imagem JPEG, PNG ou WebP.',
    );
  });

  it('aceita até 10 MB e recusa acima disso', () => {
    expect(problemaDaImagem(arquivo('a.png', 'image/png', TAMANHO_MAXIMO_IMAGEM_BYTES))).toBeUndefined();
    expect(problemaDaImagem(arquivo('a.png', 'image/png', TAMANHO_MAXIMO_IMAGEM_BYTES + 1))).toBe(
      'A imagem passa de 10 MB. Escolha uma menor.',
    );
  });
});

describe('ladoMaximoParaLargura', () => {
  it('não muda imagem com até 800 px de largura', () => {
    expect(ladoMaximoParaLargura(800, 600)).toBe(800);
    expect(ladoMaximoParaLargura(500, 1200)).toBe(1200);
  });

  it('aceita outra largura máxima, como os 1600 px da capa', () => {
    expect(ladoMaximoParaLargura(3200, 2400, 1600)).toBe(1600);
    expect(ladoMaximoParaLargura(1600, 900, 1600)).toBe(1600);
  });

  it('reduz a imagem larga para 800 px de largura', () => {
    expect(ladoMaximoParaLargura(4000, 3000)).toBe(LARGURA_MAXIMA_IMAGEM_PX);
  });

  it('em imagem alta e larga, limita o lado maior para a largura ficar em 800 px', () => {
    expect(ladoMaximoParaLargura(1000, 3001)).toBe(2400);
  });
});

describe('comprimirImagem', () => {
  beforeEach(() => {
    comprimirSimulado.mockResolvedValue(arquivo('saida', 'image/webp', 3));
  });

  it('converte para WebP com a largura limitada e devolve um arquivo .webp', async () => {
    const fechar = simularLeituraImagem(1600, 1200);
    const original = arquivo('Foto da Loja.JPG', 'image/jpeg');

    const resultado = await comprimirImagem(original);

    expect(comprimirSimulado).toHaveBeenCalledWith(original, {
      fileType: 'image/webp',
      maxWidthOrHeight: 800,
      initialQuality: 0.8,
      useWebWorker: false,
    });
    expect(resultado.name).toBe('Foto da Loja.webp');
    expect(resultado.type).toBe('image/webp');
    expect(resultado.size).toBe(3);
    expect(fechar).toHaveBeenCalled();
  });

  it('acrescenta .webp ao nome sem extensão', async () => {
    simularLeituraImagem(10, 10);

    const resultado = await comprimirImagem(arquivo('logo', 'image/png'));

    expect(resultado.name).toBe('logo.webp');
  });

  it.each([
    [0, 0],
    [0, 600],
    [600, 0],
  ])('imagem que o navegador mede %i x %i não chega à compressão: vira ErroLeituraImagem', async (largura, altura) => {
    simularLeituraImagem(largura, altura);

    const erro = await comprimirImagem(arquivo('vazia.png', 'image/png')).catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroLeituraImagem);
    expect(comprimirSimulado).not.toHaveBeenCalled();
  });

  it('libera a imagem mesmo quando a leitura das medidas falha', async () => {
    const fechar = vi.fn();
    const ilegivel = { close: fechar, get width(): number { throw new Error('x'); }, height: 1 };
    vi.stubGlobal('createImageBitmap', vi.fn(async () => ilegivel));

    const erro = await comprimirImagem(arquivo('foto.png', 'image/png')).catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroLeituraImagem);
    expect(fechar).toHaveBeenCalled();
  });

  it.each([
    ['a leitura das dimensões', () => vi.stubGlobal('createImageBitmap', vi.fn(async () => Promise.reject(new Error('x'))))],
    ['a compressão', () => { simularLeituraImagem(10, 10); comprimirSimulado.mockRejectedValue(new Error('x')); }],
  ])('falha em %s vira ErroLeituraImagem, com a mensagem para o usuário', async (_etapa, simular) => {
    simular();

    const erro = await comprimirImagem(arquivo('foto.png', 'image/png')).catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroLeituraImagem);
    expect(erro).toHaveProperty('message', 'Não foi possível ler esta imagem. Escolha outra.');
  });
});
