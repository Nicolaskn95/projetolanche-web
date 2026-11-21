import { MD_PATH } from "@affordances/md/next/proxy";

import { slugSchema } from "@/contratos";

import { agentesMdAtivo } from "./agentes-md";

/**
 * O que o primeiro trecho de um caminho representa (RNF03, seção 3.2 do ARQUITETURA.md).
 * - `plataforma`: a página inicial, uma área fixa do sistema (`/painel`, `/admin`) ou uma rota
 *   das páginas em markdown para agentes (contratos/decisoes/affordances-md.md).
 * - `loja`: o cardápio público de uma loja; o trecho é um slug válido e não reservado.
 * - `inexistente`: qualquer outro trecho (reservado ou fora do formato). Nunca é loja.
 */
export type ClasseCaminho = "plataforma" | "loja" | "inexistente";

/**
 * Para onde o proxy reescreve os caminhos `inexistente`. Nenhuma rota do App Router
 * atende esse caminho, então o Next.js responde 404 com `app/not-found.tsx`, já no HTML do
 * servidor. O `_` fica fora do formato de slug: nenhuma loja tem esse endereço. Se um dia
 * `[slug]` ganhar uma subrota dinâmica, o layout da loja precisa recusar o trecho com
 * `ehSlugDeLoja`.
 */
export const CAMINHO_NAO_ENCONTRADO = "/_nao-encontrado/_";

/** Áreas com rota própria no App Router. Também estão em `SLUGS_RESERVADOS`. */
const AREAS_DA_PLATAFORMA: readonly string[] = ["", "painel", "admin"];

/**
 * Rotas de `@affordances/md`: os índices para agentes e o handler que converte uma página em
 * markdown. O handler busca a página pedida na própria origem, e essa busca passa de novo pelo
 * proxy, que aplica a regra da página.
 */
const ROTAS_DE_AGENTES: readonly string[] = ["/llms.txt", "/llms-full.txt"];
const HANDLER_MARKDOWN = new RegExp(`^${MD_PATH}(/|$)`);

/** Um trecho só identifica loja se tiver o formato de slug e não for reservado. */
export function ehSlugDeLoja(trecho: string): boolean {
  return slugSchema.safeParse(trecho).success;
}

/** Desligadas em produção (`agentesMdAtivo`): lá `/llms*.txt` e o handler são caminhos sem loja. */
function ehRotaDeAgentes(caminho: string): boolean {
  return (
    agentesMdAtivo() &&
    (ROTAS_DE_AGENTES.includes(caminho) || HANDLER_MARKDOWN.test(caminho))
  );
}

/** A página de acompanhamento do pedido, `/<slug>/pedidos/<token>`: dado de um cliente. */
export function ehPaginaDoPedido(caminho: string): boolean {
  return /^\/[^/]+\/pedidos\/[^/]+\/?$/u.test(caminho);
}

export function classificarCaminho(caminho: string): ClasseCaminho {
  const [, trecho] = caminho.split("/");
  if (AREAS_DA_PLATAFORMA.includes(trecho) || ehRotaDeAgentes(caminho)) {
    return "plataforma";
  }
  return ehSlugDeLoja(trecho) ? "loja" : "inexistente";
}
