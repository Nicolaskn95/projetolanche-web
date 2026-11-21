/*
 * Aparência das ações no cardápio e no checkout. A ação principal usa a cor da loja (RNF07) e o
 * texto de contraste calculado para ela; a secundária fica nos tons neutros da página.
 */

export const FOCO_LOJA = 'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto';

export const ESTILO_ACAO_LOJA =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-principal px-6 text-base font-bold text-principal-contraste shadow-sm transition hover:brightness-95 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-texto active:brightness-90 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none disabled:hover:brightness-100';

export const ESTILO_ACAO_SECUNDARIA_LOJA = `inline-flex min-h-12 items-center justify-center rounded-full border border-borda px-6 font-semibold hover:border-texto-suave hover:bg-fundo active:bg-borda ${FOCO_LOJA}`;
