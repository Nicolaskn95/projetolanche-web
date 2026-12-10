/*
 * O estilo da barra de cima do painel (R4-12, S4-15), num só lugar: a barra, o botão que abre, o
 * painel flutuante e o item dele. O sino (F75) e o menu do avatar (F76) usam as mesmas peças.
 */

/** A barra: 64 px, superfície opaca, borda embaixo; fixa no topo ao rolar (R4-17) e âncora do painel no celular. */
export const CLASSE_BARRA_DE_CIMA = 'sticky top-0 z-40 flex h-16 shrink-0 items-center gap-3 border-b border-borda bg-superficie md:gap-4';

export const FOCO_DA_BARRA = 'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto';

/** O botão que abre: alvo de 44 px, transparente; o círculo de 36 px dentro recebe hover, foco e bolinha. */
export const CLASSE_BOTAO_QUE_ABRE = 'group relative grid size-11 cursor-pointer place-items-center rounded-full outline-none';

export const CLASSE_CIRCULO_DO_BOTAO =
  'relative grid size-9 place-items-center rounded-full text-texto-suave transition-colors group-hover:bg-borda/40 group-hover:text-texto group-focus-visible:outline-3 group-focus-visible:outline-offset-2 group-focus-visible:outline-texto';

/** O painel flutuante: cantos, borda fina, sombra suave e respiro de 6 px. */
export const CLASSE_PAINEL_FLUTUANTE = 'z-30 rounded-xl border border-borda bg-superficie p-1.5 shadow-lg';

export const CLASSE_CABECALHO_DO_PAINEL = 'border-b border-borda px-2.5 pt-1 pb-2 text-sm font-semibold text-texto';

/** O item do painel: 44 px no mínimo, ícone ou texto com espaço de 10 px, hover suave. */
export const CLASSE_ITEM_DO_PAINEL = `flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-texto transition-colors hover:bg-borda/40 disabled:cursor-not-allowed ${FOCO_DA_BARRA}`;
