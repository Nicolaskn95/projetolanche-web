import { LARGURA_MAXIMA_IMAGEM_PX } from '@/contratos';

import { ErroLeituraImagem } from './comprimir-imagem';

export const LADO_QUADRO_RECORTE = 280;
export const ZOOM_MINIMO = 1;
export const ZOOM_MAXIMO = 3;
export const PASSO_ZOOM = 0.05;
export const PASSO_TECLADO_PX = 10;

export interface DimensoesImagem {
  readonly largura: number;
  readonly altura: number;
}

export interface PosicaoRecorte {
  readonly x: number;
  readonly y: number;
}

export interface RetanguloRecorte {
  readonly x: number;
  readonly y: number;
  readonly lado: number;
}

export interface QuadroDesenho {
  readonly largura: number;
  readonly altura: number;
  readonly x: number;
  readonly y: number;
}

function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, valor)) + 0;
}

/** Escala que faz a imagem cobrir o quadro quadrado no zoom atual. */
function escalaNoQuadro(dimensoes: DimensoesImagem, zoom: number): number {
  return (LADO_QUADRO_RECORTE / Math.min(dimensoes.largura, dimensoes.altura)) * zoom;
}

/** Garante o zoom dentro do intervalo permitido. */
export function limitarZoom(zoom: number): number {
  return limitar(zoom, ZOOM_MINIMO, ZOOM_MAXIMO);
}

/** Limita o deslocamento para que nenhuma borda vazia apareça dentro do quadro quadrado. */
export function limitarPosicao(
  dimensoes: DimensoesImagem,
  zoom: number,
  posicao: PosicaoRecorte,
): PosicaoRecorte {
  const escala = escalaNoQuadro(dimensoes, zoom);
  const limiteX = Math.max(0, (dimensoes.largura * escala - LADO_QUADRO_RECORTE) / 2);
  const limiteY = Math.max(0, (dimensoes.altura * escala - LADO_QUADRO_RECORTE) / 2);
  return {
    x: limitar(posicao.x, -limiteX, limiteX),
    y: limitar(posicao.y, -limiteY, limiteY),
  };
}

/** Tamanho e deslocamento da imagem dentro do quadro de prévia, em pixels de tela. */
export function quadroDesenho(
  dimensoes: DimensoesImagem,
  zoom: number,
  posicao: PosicaoRecorte,
): QuadroDesenho {
  const escala = escalaNoQuadro(dimensoes, zoom);
  const largura = dimensoes.largura * escala;
  const altura = dimensoes.altura * escala;
  return {
    largura,
    altura,
    x: (LADO_QUADRO_RECORTE - largura) / 2 + posicao.x,
    y: (LADO_QUADRO_RECORTE - altura) / 2 + posicao.y,
  };
}

/** Retângulo quadrado na imagem original correspondente ao que aparece no quadro. */
export function calcularAreaRecorte(
  dimensoes: DimensoesImagem,
  zoom: number,
  posicao: PosicaoRecorte,
): RetanguloRecorte {
  const escala = escalaNoQuadro(dimensoes, zoom);
  const lado = Math.min(dimensoes.largura, dimensoes.altura) / zoom;
  return {
    x: (dimensoes.largura - lado) / 2 - posicao.x / escala,
    y: (dimensoes.altura - lado) / 2 - posicao.y / escala,
    lado,
  };
}

/** Converte o canvas para Blob PNG; falha se o navegador não produzir a imagem. */
function canvasParaBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolver, rejeitar) => {
    canvas.toBlob((blob) => {
      if (blob === null) {
        rejeitar(new Error('O navegador não gerou a imagem recortada.'));
        return;
      }
      resolver(blob);
    }, 'image/png');
  });
}

/**
 * Recorta a imagem no canvas do navegador na proporção quadrada e devolve um novo `File`
 * pronto para seguir para a compressão (RNF17).
 */
export async function recortarImagem(
  arquivo: File,
  dimensoes: DimensoesImagem,
  zoom: number,
  posicao: PosicaoRecorte,
): Promise<File> {
  try {
    const area = calcularAreaRecorte(dimensoes, zoom, posicao);
    const ladoSaida = Math.min(LARGURA_MAXIMA_IMAGEM_PX, Math.round(area.lado));
    const canvas = document.createElement('canvas');
    canvas.width = ladoSaida;
    canvas.height = ladoSaida;
    const contexto = canvas.getContext('2d');
    if (contexto === null) {
      throw new Error('Contexto 2D indisponível.');
    }
    const bitmap = await createImageBitmap(arquivo);
    try {
      contexto.drawImage(bitmap, area.x, area.y, area.lado, area.lado, 0, 0, ladoSaida, ladoSaida);
    } finally {
      bitmap.close();
    }
    const blob = await canvasParaBlob(canvas);
    return new File([blob], arquivo.name, { type: 'image/png' });
  } catch (erro) {
    throw new ErroLeituraImagem(erro);
  }
}
