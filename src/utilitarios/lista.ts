/**
 * Uma cópia da lista com o item da posição trocado com o vizinho de cima (-1) ou de baixo (1).
 * Na ponta da lista, a ordem não muda.
 */
export function comItemMovido<T>(lista: readonly T[], indice: number, deslocamento: -1 | 1): T[] {
  const copia = [...lista];
  const destino = indice + deslocamento;
  if (destino < 0 || destino >= copia.length) {
    return copia;
  }
  [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
  return copia;
}

/**
 * Os identificadores de todos os itens, na ordem em que ficam depois de mover o item uma
 * posição para cima (-1) ou para baixo (1): é o corpo das rotas de ordenação.
 */
export function idsComItemMovido(
  itens: readonly { readonly id: string }[],
  id: string,
  deslocamento: -1 | 1,
): string[] {
  const ids = itens.map((item) => item.id);
  return comItemMovido(ids, ids.indexOf(id), deslocamento);
}
