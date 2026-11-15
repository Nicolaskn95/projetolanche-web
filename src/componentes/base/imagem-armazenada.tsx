import Image from 'next/image';

import { juntarClasses } from '@/utilitarios/juntar-classes';

interface PropriedadesImagemArmazenada {
  readonly url: string;
  readonly descricao: string;
  /** Lado do quadro em pixels, para o navegador reservar o espaço. */
  readonly lado: number;
  readonly className?: string;
}

/**
 * Imagem gravada pelo back-end no armazenamento (logo ou foto do produto). Vai sem otimização
 * do Next.js: o back-end já grava em WebP com no máximo 800 px de largura (seção 10 do
 * ARQUITETURA.md).
 */
export function ImagemArmazenada({ url, descricao, lado, className }: PropriedadesImagemArmazenada) {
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
