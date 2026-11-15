import type { CardapioPainel, GrupoOpcoes, Produto } from '@/contratos';

import { comItemSalvo } from './lista';

/*
 * Como o cardápio da tela de gestão muda depois de cada resposta da API sobre produtos.
 * Cada categoria mostra os seus produtos pela `ordem`; em quantos produtos cada grupo de
 * opções está é recontado a partir dos produtos, para o aviso de exclusão do grupo valer.
 */

/** Os produtos da categoria, na ordem em que o cliente os vê. */
export function produtosDaCategoria(produtos: readonly Produto[], categoriaId: string): Produto[] {
  return produtos.filter((produto) => produto.categoriaId === categoriaId).toSorted((a, b) => a.ordem - b.ordem);
}

/** O cardápio com o uso de cada grupo contado nos produtos que ele tem agora. */
function comUsoDosGrupos(cardapio: CardapioPainel): CardapioPainel {
  const gruposOpcoes = cardapio.gruposOpcoes.map((grupo) => ({
    ...grupo,
    quantidadeProdutos: cardapio.produtos.filter((produto) => produto.gruposOpcoesIds.includes(grupo.id)).length,
  }));
  return { ...cardapio, gruposOpcoes };
}

/** O produto devolvido pela API: troca no lugar o que já existe, ou entra como novo. */
export function comProdutoSalvo(cardapio: CardapioPainel, salvo: Produto): CardapioPainel {
  return comUsoDosGrupos({ ...cardapio, produtos: comItemSalvo(cardapio.produtos, salvo) });
}

/** O cardápio sem o produto excluído. */
export function semProduto(cardapio: CardapioPainel, produtoId: string): CardapioPainel {
  return comUsoDosGrupos({ ...cardapio, produtos: cardapio.produtos.filter((produto) => produto.id !== produtoId) });
}

/** Os produtos de uma categoria renumerados na ordem aceita pela API; os demais não mudam. */
export function comProdutosNaOrdem(cardapio: CardapioPainel, ids: readonly string[]): CardapioPainel {
  const produtos = cardapio.produtos.map((produto) =>
    ids.includes(produto.id) ? { ...produto, ordem: ids.indexOf(produto.id) } : produto,
  );
  return { ...cardapio, produtos };
}

/** Os nomes dos grupos do produto, na ordem em que o cliente os vê. */
export function nomesDosGruposDoProduto(produto: Produto, gruposOpcoes: readonly GrupoOpcoes[]): string[] {
  return produto.gruposOpcoesIds.flatMap((id) => gruposOpcoes.find((grupo) => grupo.id === id)?.nome ?? []);
}
