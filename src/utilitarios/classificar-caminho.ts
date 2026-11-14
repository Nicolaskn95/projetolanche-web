import { slugSchema } from '@/contratos';

/**
 * O que o primeiro trecho de um caminho representa (RNF03, seção 3.2 do ARQUITETURA.md).
 * - `plataforma`: a página inicial ou uma área fixa do sistema (`/painel`, `/admin`).
 * - `loja`: o cardápio público de uma loja; o trecho é um slug válido e não reservado.
 * - `inexistente`: qualquer outro trecho (reservado ou fora do formato). Nunca é loja.
 */
export type ClasseCaminho = 'plataforma' | 'loja' | 'inexistente';

/**
 * Para onde o proxy reescreve os caminhos `inexistente`. Nenhuma rota do App Router
 * atende esse caminho, então o Next.js responde 404 com `app/not-found.tsx`, já no HTML do
 * servidor. O `_` fica fora do formato de slug: nenhuma loja tem esse endereço. Se um dia
 * `[slug]` ganhar uma subrota dinâmica, o layout da loja precisa recusar o trecho com
 * `ehSlugDeLoja`.
 */
export const CAMINHO_NAO_ENCONTRADO = '/_nao-encontrado/_';

/** Áreas com rota própria no App Router. Também estão em `SLUGS_RESERVADOS`. */
const AREAS_DA_PLATAFORMA: readonly string[] = ['', 'painel', 'admin'];

/** Um trecho só identifica loja se tiver o formato de slug e não for reservado. */
export function ehSlugDeLoja(trecho: string): boolean {
  return slugSchema.safeParse(trecho).success;
}

export function classificarCaminho(caminho: string): ClasseCaminho {
  const [, trecho] = caminho.split('/');
  if (AREAS_DA_PLATAFORMA.includes(trecho)) {
    return 'plataforma';
  }
  return ehSlugDeLoja(trecho) ? 'loja' : 'inexistente';
}
