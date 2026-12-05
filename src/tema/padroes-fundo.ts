import type { PadraoFundo } from '@/contratos';

/** Rótulo de cada padrão decorativo do fundo do cardápio (RF35). */
export const ROTULOS_PADRAO_FUNDO: Readonly<Record<PadraoFundo, string>> = {
  nenhum: 'Nenhum',
  bolinhas: 'Bolinhas',
  pontilhado: 'Pontilhado',
  quadriculado: 'Quadriculado',
  listras: 'Listras diagonais',
  xadrez: 'Xadrez',
  ondas: 'Ondas',
  losangos: 'Losangos',
  circulos: 'Círculos',
};

/** Classe utilitária (em `globals.css`) do padrão; vazia para o fundo liso. */
export function classePadraoFundo(padrao: PadraoFundo): string {
  return padrao === 'nenhum' ? '' : `fundo-padrao-${padrao}`;
}
