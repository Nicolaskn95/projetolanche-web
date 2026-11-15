import Image from 'next/image';

import { juntarClasses } from '@/utilitarios/juntar-classes';

interface PropriedadesImagemLogo {
  readonly url: string;
  readonly descricao: string;
  /** Lado do quadro em pixels, para o navegador reservar o espaço. */
  readonly lado: number;
  readonly className?: string;
}

/**
 * Logo da loja, inteiro dentro do quadro. Vai sem otimização do Next.js: o back-end já grava
 * o logo em WebP com no máximo 800 px de largura (seção 10 do ARQUITETURA.md).
 */
export function ImagemLogo({ url, descricao, lado, className }: PropriedadesImagemLogo) {
  return (
    <Image
      src={url}
      alt={descricao}
      width={lado}
      height={lado}
      unoptimized
      className={juntarClasses('size-full object-contain', className)}
    />
  );
}
