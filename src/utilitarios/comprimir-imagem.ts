import imageCompression from 'browser-image-compression';

import {
  LARGURA_MAXIMA_IMAGEM_PX,
  TAMANHO_MAXIMO_IMAGEM_BYTES,
  TIPOS_IMAGEM_ACEITOS,
} from '@/contratos';

/*
 * Preparo de imagem no navegador antes do envio (seção 10 do ARQUITETURA.md, RNF17): usado
 * pelo logo da loja e pela foto do produto.
 */

/** Tipos aceitos, também para o atributo `accept` do campo de arquivo. */
export const TIPOS_ACEITOS_NO_CAMPO = TIPOS_IMAGEM_ACEITOS.join(',');

const TIPO_WEBP = 'image/webp';

/** Qualidade do WebP: o back-end reprocessa tudo; aqui o objetivo é um envio leve. */
const QUALIDADE_WEBP = 0.8;

/**
 * O que impede de enviar o arquivo original, conferido antes da compressão: depois dela o
 * tamanho e o tipo já não são os do original (o back-end confere de novo).
 */
export function problemaDaImagem(arquivo: File): string | undefined {
  if (!(TIPOS_IMAGEM_ACEITOS as readonly string[]).includes(arquivo.type)) {
    return 'Use uma imagem JPEG, PNG ou WebP.';
  }
  if (arquivo.size > TAMANHO_MAXIMO_IMAGEM_BYTES) {
    return 'A imagem passa de 10 MB. Escolha uma menor.';
  }
  return undefined;
}

/**
 * A biblioteca só limita o lado maior; para limitar a largura, o lado maior é reduzido na
 * mesma proporção que leva a largura ao máximo (800 px; a capa usa 1600 px). Imagem mais estreita
 * fica como está.
 */
export function ladoMaximoParaLargura(
  largura: number,
  altura: number,
  larguraMaxima: number = LARGURA_MAXIMA_IMAGEM_PX,
): number {
  return Math.floor(Math.max(largura, altura) * Math.min(1, larguraMaxima / largura));
}

/** O navegador não conseguiu ler ou converter a imagem (arquivo corrompido, por exemplo). */
export class ErroLeituraImagem extends Error {
  constructor(causa: unknown) {
    super('Não foi possível ler esta imagem. Escolha outra.', { cause: causa });
    this.name = 'ErroLeituraImagem';
  }
}

/**
 * Mede a imagem e a libera. As medidas são lidas antes do `close()`: depois dele o navegador
 * passa a medir o bitmap como 0 x 0. Medida zerada é imagem que não dá para converter.
 */
export async function lerDimensoes(arquivo: File): Promise<{ largura: number; altura: number }> {
  const imagem = await createImageBitmap(arquivo);
  try {
    const { width: largura, height: altura } = imagem;
    if (largura === 0 || altura === 0) {
      throw new Error('A imagem foi lida com 0 x 0.');
    }
    return { largura, altura };
  } finally {
    imagem.close();
  }
}

/** Nome do arquivo com a extensão trocada por `.webp`. */
function nomeWebp(nome: string): string {
  return `${nome.replace(/\.[^.]+$/, '')}.webp`;
}

async function converterParaWebp(arquivo: File, larguraMaxima: number): Promise<File> {
  const { largura, altura } = await lerDimensoes(arquivo);
  const comprimido = await imageCompression(arquivo, {
    fileType: TIPO_WEBP,
    maxWidthOrHeight: ladoMaximoParaLargura(largura, altura, larguraMaxima),
    initialQuality: QUALIDADE_WEBP,
    useWebWorker: false,
  });
  return new File([comprimido], nomeWebp(arquivo.name), { type: TIPO_WEBP });
}

/**
 * Converte para WebP com no máximo 800 px de largura (ou `larguraMaxima`). Roda sem web worker: com ele a
 * biblioteca baixaria o próprio código de um CDN externo. Qualquer falha do navegador vira
 * `ErroLeituraImagem`, com a mensagem para mostrar.
 */
export async function comprimirImagem(
  arquivo: File,
  larguraMaxima: number = LARGURA_MAXIMA_IMAGEM_PX,
): Promise<File> {
  try {
    return await converterParaWebp(arquivo, larguraMaxima);
  } catch (erro) {
    throw new ErroLeituraImagem(erro);
  }
}
