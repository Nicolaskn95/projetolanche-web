import { type CardapioPublico, rotaObterCardapioPublico } from '@/contratos';

import { chamarRotaComCorpo } from './api/cliente-http';

/*
 * Rota pública do cliente final: a loja vem só do slug da URL; nada de token nem `tenantId`
 * (RNF14). Chamada no servidor do Next.js, com base em `URL_API_INTERNA` e sem cache (seção 3.3).
 */

/** `GET /api/publico/lojas/:slug/cardapio`: a loja e o cardápio dela (RF01). */
export function obterCardapioPublico(slug: string): Promise<CardapioPublico> {
  return chamarRotaComCorpo(rotaObterCardapioPublico, { parametros: { slug } });
}
