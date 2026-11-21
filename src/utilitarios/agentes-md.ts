/*
 * `@affordances/md` (páginas em markdown para agentes de IA) só vale em desenvolvimento
 * (contratos/decisoes/affordances-md.md). Com `NODE_ENV=production` o handler, o `withMd`
 * (em `next.config.ts`), o `mdProxy` e os `/llms*.txt` ficam desligados e o site responde
 * como se a biblioteca não existisse. Esta é a única decisão; o `next.config.ts` repete a
 * mesma condição porque não alcança o alias `@/`.
 */

/** As páginas em markdown para agentes estão ligadas (todo ambiente, menos produção). */
export function agentesMdAtivo(): boolean {
  return process.env.NODE_ENV !== "production";
}

/** Uma rota de agentes que, desligada, responde 404 sem chamar a biblioteca. */
export function somenteEmDesenvolvimento<A extends unknown[]>(
  rota: (...argumentos: A) => Response | Promise<Response>,
): (...argumentos: A) => Response | Promise<Response> {
  return (...argumentos) =>
    agentesMdAtivo()
      ? rota(...argumentos)
      : new Response("Not Found", { status: 404 });
}
