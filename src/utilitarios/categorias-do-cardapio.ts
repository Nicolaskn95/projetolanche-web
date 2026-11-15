import type { CardapioPainel, Categoria } from '@/contratos';

import { comItemSalvo } from './lista';

/*
 * Como o cardápio da tela de gestão muda depois de cada resposta da API sobre categorias.
 * A lista de categorias fica sempre na ordem do cardápio; o resto do cardápio não muda.
 */

/** A categoria devolvida pela API: troca no lugar a que já existe, ou entra no fim se é nova. */
export function comCategoriaSalva(cardapio: CardapioPainel, salva: Categoria): CardapioPainel {
  return { ...cardapio, categorias: comItemSalvo(cardapio.categorias, salva) };
}

/** O cardápio sem a categoria excluída. */
export function semCategoria(cardapio: CardapioPainel, categoriaId: string): CardapioPainel {
  return { ...cardapio, categorias: cardapio.categorias.filter((c) => c.id !== categoriaId) };
}

/** O cardápio com as categorias na ordem dos identificadores aceita pela API, renumeradas. */
export function comCategoriasNaOrdem(cardapio: CardapioPainel, ids: readonly string[]): CardapioPainel {
  const categorias = cardapio.categorias
    .toSorted((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
    .map((categoria, ordem) => ({ ...categoria, ordem }));
  return { ...cardapio, categorias };
}
