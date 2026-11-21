/*
 * Regras da personalização do item (RF02): o que o cliente pode marcar em cada grupo de
 * opções, quando o item está pronto para adicionar e quanto ele custa (seção 5.2). O preço
 * aqui é estimativa para a tela; o valor oficial é o do back-end.
 */
import type { GrupoOpcoesPublico, OpcaoPublica, ProdutoPublico } from '@/contratos';

/** As opções marcadas, pelo `id` de cada grupo. Grupo sem entrada não tem escolha. */
export type Escolhas = Readonly<Record<string, readonly string[]>>;

export const SEM_ESCOLHAS: Escolhas = {};

export function escolhidasNoGrupo(escolhas: Escolhas, grupo: GrupoOpcoesPublico): readonly string[] {
  return Object.entries(escolhas).flatMap(([id, opcoes]) => (id === grupo.id ? opcoes : []));
}

/**
 * As escolhas depois de o cliente tocar na opção: desmarca a que já estava marcada; no grupo
 * de uma escolha só, troca a escolha; nos demais, soma até o máximo. Opção esgotada e opção
 * além do máximo deixam as escolhas como estavam.
 */
export function alternarOpcao(escolhas: Escolhas, grupo: GrupoOpcoesPublico, opcao: OpcaoPublica): Escolhas {
  const marcadas = escolhidasNoGrupo(escolhas, grupo);
  if (marcadas.includes(opcao.id)) {
    return comGrupo(escolhas, grupo, marcadas.filter((id) => id !== opcao.id));
  }
  if (opcao.esgotada || grupoNoLimite(grupo, escolhas)) {
    return escolhas;
  }
  return comGrupo(escolhas, grupo, grupo.maximo === 1 ? [opcao.id] : [...marcadas, opcao.id]);
}

function comGrupo(escolhas: Escolhas, grupo: GrupoOpcoesPublico, marcadas: readonly string[]): Escolhas {
  return { ...escolhas, [grupo.id]: marcadas };
}

/**
 * O grupo chegou ao máximo e as opções ainda livres não podem ser marcadas. O grupo de uma
 * escolha só nunca chega: marcar outra opção troca a escolha.
 */
export function grupoNoLimite(grupo: GrupoOpcoesPublico, escolhas: Escolhas): boolean {
  return grupo.maximo > 1 && escolhidasNoGrupo(escolhas, grupo).length >= grupo.maximo;
}

/** Os grupos que ainda não têm o mínimo de escolhas. Vazio, o item pode ser adicionado. */
export function gruposPendentes(produto: ProdutoPublico, escolhas: Escolhas): GrupoOpcoesPublico[] {
  return produto.gruposOpcoes.filter((grupo) => escolhidasNoGrupo(escolhas, grupo).length < grupo.minimo);
}

/** Preço do item: preço base mais a soma dos adicionais marcados, em centavos (seção 5.2). */
export function precoDoItem(produto: ProdutoPublico, escolhas: Escolhas): number {
  return produto.gruposOpcoes.reduce(
    (total, grupo) =>
      grupo.opcoes
        .filter((opcao) => escolhidasNoGrupo(escolhas, grupo).includes(opcao.id))
        .reduce((soma, opcao) => soma + opcao.precoAdicional, total),
    produto.preco,
  );
}

/**
 * O item pode ser montado: cada grupo tem opções disponíveis para chegar ao mínimo. Se não
 * tem, o produto é tratado como indisponível (dúvida 2 da seção 12.2).
 */
export function produtoMontavel(produto: ProdutoPublico): boolean {
  return produto.gruposOpcoes.every(
    (grupo) => grupo.opcoes.filter((opcao) => !opcao.esgotada).length >= grupo.minimo,
  );
}

/** A regra do grupo por extenso, como "Escolha 1", "Escolha de 2 a 3" ou "Escolha até 2". */
export function regraDoGrupo(grupo: GrupoOpcoesPublico): string {
  if (grupo.minimo === 0) {
    return `Escolha até ${grupo.maximo}`;
  }
  return grupo.minimo === grupo.maximo
    ? `Escolha ${grupo.minimo}`
    : `Escolha de ${grupo.minimo} a ${grupo.maximo}`;
}

/** A marca do produto que não pode ser adicionado, ou `null` se ele pode ser personalizado. */
export function marcaDeIndisponivel(produto: ProdutoPublico): 'Esgotado' | 'Indisponível' | null {
  if (produto.esgotado) {
    return 'Esgotado';
  }
  return produtoMontavel(produto) ? null : 'Indisponível';
}
