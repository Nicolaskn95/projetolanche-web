import { notFound } from 'next/navigation';
import { cache, type ComponentType, createElement } from 'react';

import type { CardapioPublico, LojaPublica } from '@/contratos';
import { temCodigo } from '@/servicos/api/erro-api';
import { obterCardapioPublico } from '@/servicos/cardapio-publico.servico';

/**
 * O cardápio da loja do slug, ou `null` se não há loja nele (LOJA_NAO_ENCONTRADA). Qualquer
 * outro erro segue adiante. O `cache` do React guarda o resultado só durante a requisição:
 * os metadados, o layout e a página da loja usam uma única chamada à API (seção 3.6).
 */
export const buscarCardapioDaLoja = cache(async (slug: string): Promise<CardapioPublico | null> => {
  try {
    return await obterCardapioPublico(slug);
  } catch (erro) {
    if (temCodigo(erro, 'LOJA_NAO_ENCONTRADA')) {
      return null;
    }
    throw erro;
  }
});

/**
 * Página de `/<slug>/...` que mostra a tela da loja do slug. Usa a mesma busca do layout, uma por
 * requisição; slug sem loja chama `notFound()` antes de qualquer envio, e o status sai 404 (seção 3.6).
 */
export function criarPaginaDaLoja(Tela: ComponentType<{ readonly loja: LojaPublica }>) {
  return async function PaginaDaLoja({ params }: { readonly params: Promise<{ slug: string }> }) {
    const cardapio = await buscarCardapioDaLoja((await params).slug);
    if (!cardapio) {
      notFound();
    }
    return createElement(Tela, { loja: cardapio.loja });
  };
}
