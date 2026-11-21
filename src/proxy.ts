import { mdProxy } from '@affordances/md/next/proxy';
import type { NextRequest } from 'next/server';

import { CAMINHO_NAO_ENCONTRADO, classificarCaminho } from '@/utilitarios/classificar-caminho';

/**
 * Proxy do Next.js 16 (antigo middleware), RNF03. Um primeiro trecho reservado ou fora do
 * formato de slug nunca chega a `[slug]` como loja: vai para a página de não encontrado.
 * A decisão é de `classificarCaminho`, aplicada à página pedida (`md.page`) tanto em HTML
 * quanto em markdown (`/x.md` ou `Accept: text/markdown`, contratos/decisoes/affordances-md.md).
 */
export function proxy(requisicao: NextRequest) {
  const md = mdProxy(requisicao);
  if (classificarCaminho(md.page.pathname) === 'inexistente') {
    return md.rewrite(new URL(CAMINHO_NAO_ENCONTRADO, requisicao.url));
  }
  return md.next();
}

export const config = {
  // Arquivos internos do Next.js e o ícone não passam pelo proxy.
  matcher: ['/((?!_next/|__nextjs|favicon\\.ico$).*)'],
};
