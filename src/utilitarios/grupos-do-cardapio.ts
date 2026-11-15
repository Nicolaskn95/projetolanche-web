import type { CardapioPainel, GrupoOpcoes } from '@/contratos';

/*
 * Como o cardápio da tela de gestão muda depois de cada resposta da API sobre grupos de
 * opções, e como um grupo é descrito para o lojista. Os grupos ficam na ordem do nome, como
 * a API os devolve.
 */

function porNome(a: GrupoOpcoes, b: GrupoOpcoes): number {
  return a.nome.localeCompare(b.nome);
}

/** O grupo devolvido pela API no lugar do que já existe, ou como novo, na ordem do nome. */
export function comGrupoSalvo(cardapio: CardapioPainel, salvo: GrupoOpcoes): CardapioPainel {
  const outros = cardapio.gruposOpcoes.filter((grupo) => grupo.id !== salvo.id);
  return { ...cardapio, gruposOpcoes: [...outros, salvo].toSorted(porNome) };
}

/** O cardápio sem o grupo excluído, que também sai dos produtos que o usavam. */
export function semGrupo(cardapio: CardapioPainel, grupoId: string): CardapioPainel {
  return {
    ...cardapio,
    gruposOpcoes: cardapio.gruposOpcoes.filter((grupo) => grupo.id !== grupoId),
    produtos: cardapio.produtos.map((produto) => ({
      ...produto,
      gruposOpcoesIds: produto.gruposOpcoesIds.filter((id) => id !== grupoId),
    })),
  };
}

function contagem(quantidade: number, singular: string, plural: string): string {
  return `${quantidade} ${quantidade === 1 ? singular : plural}`;
}

/** O que o cliente precisa escolher no grupo, como "Opcional, até 3 escolhas". */
export function descreverRegraDoGrupo({ minimo, maximo }: Pick<GrupoOpcoes, 'minimo' | 'maximo'>): string {
  const ate = contagem(maximo, 'escolha', 'escolhas');
  if (minimo === 0) {
    return `Opcional, até ${ate}`;
  }
  if (minimo === maximo) {
    return `Obrigatório, escolher ${minimo}`;
  }
  return `Obrigatório, de ${minimo} a ${ate}`;
}

/** Em quantos produtos o grupo aparece. */
export function descreverUsoDoGrupo(quantidadeProdutos: number): string {
  return quantidadeProdutos === 0
    ? 'Ainda não está em nenhum produto'
    : `Usado em ${contagem(quantidadeProdutos, 'produto', 'produtos')}`;
}

/** A pergunta antes de excluir: o grupo também sai dos produtos que o usam. */
export function perguntaDeExclusao({ nome, quantidadeProdutos }: GrupoOpcoes): string {
  if (quantidadeProdutos === 0) {
    return 'Excluir este grupo?';
  }
  const sai = quantidadeProdutos === 1 ? 'sai dele' : 'sai deles';
  return `${nome} está em ${contagem(quantidadeProdutos, 'produto', 'produtos')} e ${sai}. Excluir mesmo assim?`;
}
