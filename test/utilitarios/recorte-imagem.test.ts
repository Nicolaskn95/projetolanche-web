import { describe, expect, it } from 'vitest';

import { ErroLeituraImagem } from '@/utilitarios/comprimir-imagem';
import {
  calcularAreaRecorte,
  LADO_QUADRO_RECORTE,
  limitarPosicao,
  limitarZoom,
  quadroDesenho,
  recortarImagem,
  ZOOM_MAXIMO,
  ZOOM_MINIMO,
} from '@/utilitarios/recorte-imagem';

import { simularCanvasRecorte, simularLeituraImagem } from '../apoio/imagem';

describe('geometria do recorte quadrado', () => {
  it('limita o zoom entre o mínimo e o máximo', () => {
    expect(limitarZoom(0.5)).toBe(ZOOM_MINIMO);
    expect(limitarZoom(1.75)).toBe(1.75);
    expect(limitarZoom(5)).toBe(ZOOM_MAXIMO);
  });

  it('limita o deslocamento para nunca aparecer borda vazia em paisagem, retrato e quadrado', () => {
    expect(limitarPosicao({ largura: 1600, altura: 800 }, 1, { x: 200, y: 50 })).toEqual({
      x: LADO_QUADRO_RECORTE / 2,
      y: 0,
    });
    expect(limitarPosicao({ largura: 1600, altura: 800 }, 1, { x: -200, y: -50 })).toEqual({
      x: -LADO_QUADRO_RECORTE / 2,
      y: 0,
    });
    expect(limitarPosicao({ largura: 600, altura: 1200 }, 1, { x: 40, y: 300 })).toEqual({
      x: 0,
      y: LADO_QUADRO_RECORTE / 2,
    });
    expect(limitarPosicao({ largura: 800, altura: 800 }, 1, { x: 10, y: -10 })).toEqual({ x: 0, y: 0 });
    expect(limitarPosicao({ largura: 800, altura: 800 }, 2, { x: 200, y: -200 })).toEqual({
      x: LADO_QUADRO_RECORTE / 2,
      y: -LADO_QUADRO_RECORTE / 2,
    });
  });

  it('calcula o quadro de desenho na tela', () => {
    expect(quadroDesenho({ largura: 1600, altura: 800 }, 1, { x: 20, y: 0 })).toEqual({
      largura: LADO_QUADRO_RECORTE * 2,
      altura: LADO_QUADRO_RECORTE,
      x: -LADO_QUADRO_RECORTE / 2 + 20,
      y: 0,
    });
    expect(quadroDesenho({ largura: 600, altura: 1200 }, 1, { x: 0, y: 30 })).toEqual({
      largura: LADO_QUADRO_RECORTE,
      altura: LADO_QUADRO_RECORTE * 2,
      x: 0,
      y: -LADO_QUADRO_RECORTE / 2 + 30,
    });
  });

  it('converte posição e zoom para o retângulo quadrado na imagem original', () => {
    expect(calcularAreaRecorte({ largura: 1600, altura: 800 }, 1, { x: 0, y: 0 })).toEqual({
      x: 400,
      y: 0,
      lado: 800,
    });
    expect(calcularAreaRecorte({ largura: 1600, altura: 800 }, 1, { x: LADO_QUADRO_RECORTE / 2, y: 0 })).toEqual({
      x: 0,
      y: 0,
      lado: 800,
    });
    expect(calcularAreaRecorte({ largura: 800, altura: 800 }, 2, { x: 0, y: 0 })).toEqual({
      x: 200,
      y: 200,
      lado: 400,
    });
  });
});

describe('recortarImagem', () => {
  it('desenha o recorte no canvas quadrado limitado a 800 px, fecha o bitmap e devolve o arquivo PNG', async () => {
    const fechar = simularLeituraImagem(2400, 1200);
    const { canvas, drawImage, toBlob } = simularCanvasRecorte();
    const original = new File([new Uint8Array(8)], 'marca.jpg', { type: 'image/jpeg' });

    const recortado = await recortarImagem(original, { largura: 2400, altura: 1200 }, 1, { x: 0, y: 0 });

    expect(canvas.width).toBe(800);
    expect(canvas.height).toBe(800);
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 600, 0, 1200, 1200, 0, 0, 800, 800);
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/png');
    expect(fechar).toHaveBeenCalledTimes(1);
    expect(recortado).toBeInstanceOf(File);
    expect(recortado.name).toBe('marca.jpg');
    expect(recortado.type).toBe('image/png');
  });

  it('mantém o lado da área recortada quando ela já é menor que 800 px', async () => {
    simularLeituraImagem(500, 500);
    const { canvas, drawImage } = simularCanvasRecorte();
    const original = new File([new Uint8Array(8)], 'logo.png', { type: 'image/png' });

    await recortarImagem(original, { largura: 500, altura: 500 }, 2, { x: 0, y: 0 });

    expect(canvas.width).toBe(250);
    expect(canvas.height).toBe(250);
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 125, 125, 250, 250, 0, 0, 250, 250);
  });

  it('lança ErroLeituraImagem quando o contexto 2D ou o toBlob falham', async () => {
    simularLeituraImagem(800, 800);
    simularCanvasRecorte(new Blob(['png']), false);
    const original = new File([new Uint8Array(8)], 'logo.png', { type: 'image/png' });

    await expect(recortarImagem(original, { largura: 800, altura: 800 }, 1, { x: 0, y: 0 })).rejects.toBeInstanceOf(
      ErroLeituraImagem,
    );

    simularCanvasRecorte(null, true);
    await expect(recortarImagem(original, { largura: 800, altura: 800 }, 1, { x: 0, y: 0 })).rejects.toBeInstanceOf(
      ErroLeituraImagem,
    );
  });
});
