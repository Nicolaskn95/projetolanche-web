import { mdProxy } from "@affordances/md/next/proxy";
import { type NextRequest, NextResponse } from "next/server";

import { agentesMdAtivo } from "@/utilitarios/agentes-md";
import {
  CAMINHO_NAO_ENCONTRADO,
  classificarCaminho,
  ehPaginaDoPedido,
} from "@/utilitarios/classificar-caminho";

/**
 * Proxy do Next.js 16 (antigo middleware), RNF03. Um primeiro trecho reservado ou fora do
 * formato de slug nunca chega a `[slug]` como loja: vai para a página de não encontrado.
 * A decisão é de `classificarCaminho`, aplicada à página pedida (`md.page`) tanto em HTML
 * quanto em markdown (`/x.md` ou `Accept: text/markdown`, contratos/decisoes/affordances-md.md).
 * A versão em markdown do acompanhamento do pedido também é recusada (dado do cliente).
 * Em produção o markdown está desligado: nem o `mdProxy` roda, e `.md` e `/llms*.txt` caem
 * na regra de slug.
 */
export function proxy(requisicao: NextRequest) {
  return agentesMdAtivo()
    ? proxyComMarkdown(requisicao)
    : proxyDeProducao(requisicao);
}

function proxyDeProducao(requisicao: NextRequest) {
  if (classificarCaminho(requisicao.nextUrl.pathname) === "inexistente") {
    return NextResponse.rewrite(
      new URL(CAMINHO_NAO_ENCONTRADO, requisicao.url),
    );
  }
  return NextResponse.next();
}

function proxyComMarkdown(requisicao: NextRequest) {
  const md = mdProxy(requisicao);
  const inexistente = classificarCaminho(md.page.pathname) === "inexistente";
  const pedidoEmMarkdown = md.markdown && ehPaginaDoPedido(md.page.pathname);
  if (inexistente || pedidoEmMarkdown) {
    return md.rewrite(new URL(CAMINHO_NAO_ENCONTRADO, requisicao.url));
  }
  return md.next();
}

export const config = {
  // Arquivos internos do Next.js e os ícones e o manifesto da raiz (F69) não passam pelo proxy:
  // com ponto no nome, cairiam na regra de slug e virariam 404.
  matcher: [
    "/((?!_next/|__nextjs|favicon\\.ico$|apple-icon\\.png$|manifest\\.webmanifest$).*)",
  ],
};
