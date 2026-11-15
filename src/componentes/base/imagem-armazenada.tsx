import Image from 'next/image';

import { juntarClasses } from '@/utilitarios/juntar-classes';

/** `contida`: a imagem inteira dentro do quadro (logo). `cortada`: cobre o quadro (foto). */
export type AjusteImagem = 'contida' | 'cortada';

const CLASSE_DO_AJUSTE: Readonly<Record<AjusteImagem, string>> = {
  contida: 'object-contain',
  cortada: 'object-cover',
};

interface PropriedadesImagemArmazenada {
  readonly url: string;
  readonly descricao: string;
  /** Lado do quadro em pixels, para o navegador reservar o espaço. */
  readonly lado: number;
  readonly ajuste: AjusteImagem;
  /** `eager` para a imagem da primeira dobra; as demais esperam chegar perto da tela. */
  readonly carregamento?: 'eager' | 'lazy';
  readonly className?: string;
}

/**
 * Imagem gravada pelo back-end no armazenamento (logo ou foto do produto). Vai sem otimização
 * do Next.js: o back-end já grava em WebP com no máximo 800 px de largura (seção 10 do
 * ARQUITETURA.md).
 */
export function ImagemArmazenada({
  url,
  descricao,
  lado,
  ajuste,
  carregamento = 'lazy',
  className,
}: PropriedadesImagemArmazenada) {
  return (
    <Image
      src={url}
      alt={descricao}
      width={lado}
      height={lado}
      unoptimized
      loading={carregamento}
      className={juntarClasses('size-full', CLASSE_DO_AJUSTE[ajuste], className)}
    />
  );
}
