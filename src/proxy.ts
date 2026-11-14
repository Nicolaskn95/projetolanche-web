import { type NextRequest, NextResponse } from 'next/server';

import { CAMINHO_NAO_ENCONTRADO, classificarCaminho } from '@/utilitarios/classificar-caminho';

/**
 * Proxy do Next.js 16 (antigo middleware), RNF03. Um primeiro trecho reservado ou fora do
 * formato de slug nunca chega a `[slug]` como loja: vai para a página de não encontrado.
 * A decisão é de `classificarCaminho`.
 */
export function proxy(requisicao: NextRequest) {
  if (classificarCaminho(requisicao.nextUrl.pathname) === 'inexistente') {
    return NextResponse.rewrite(new URL(CAMINHO_NAO_ENCONTRADO, requisicao.url));
  }
  return NextResponse.next();
}

export const config = {
  // Arquivos internos do Next.js e o ícone não passam pelo proxy.
  matcher: ['/((?!_next/|__nextjs|favicon\\.ico$).*)'],
};
