import type { CardapioPainel, Categoria } from '@/contratos';

import { comItemMovido } from './lista';

/*
 * Como o cardápio da tela de gestão muda depois de cada resposta da API sobre categorias.
 * A lista de categorias fica sempre na ordem do cardápio; o resto do cardápio não muda.
 */

/** A categoria devolvida pela API: troca no lugar a que já existe, ou entra no fim se é nova. */
export function comCategoriaSalva(cardapio: CardapioPainel, salva: Categoria): CardapioPainel {
  const existe = cardapio.categorias.some((categoria) => categoria.id === salva.id);
  const categorias = existe
    ? cardapio.categorias.map((categoria) => (categoria.id === salva.id ? salva : categoria))
    : [...cardapio.categorias, salva];
  return { ...cardapio, categorias };
}

/** O cardápio sem a categoria excluída. */
export function semCategoria(cardapio: CardapioPainel, categoriaId: string): CardapioPainel {
  return { ...cardapio, categorias: cardapio.categorias.filter((c) => c.id !== categoriaId) };
}

/**
 * Todos os identificadores, na ordem em que ficam depois de mover a categoria uma posição
 * para cima (-1) ou para baixo (1). Na ponta da lista, a ordem não muda.
 */
export function idsComCategoriaMovida(
  categorias: readonly Categoria[],
  categoriaId: string,
  deslocamento: -1 | 1,
): string[] {
  const ids = categorias.map((categoria) => categoria.id);
  return comItemMovido(ids, ids.indexOf(categoriaId), deslocamento);
}

/** O cardápio com as categorias na ordem dos identificadores aceita pela API, renumeradas. */
export function comCategoriasNaOrdem(cardapio: CardapioPainel, ids: readonly string[]): CardapioPainel {
  const categorias = cardapio.categorias
    .toSorted((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
    .map((categoria, ordem) => ({ ...categoria, ordem }));
  return { ...cardapio, categorias };
}
