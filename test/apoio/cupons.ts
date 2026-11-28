import type { Cupom } from '@/contratos';

/** Cupons no formato de `cupomSchema`, na ordem em que a API devolve a lista. */
export const cupomBemvindo: Cupom = {
  id: 'c1b2c3d4e5f6a7b8c9d0e1f2',
  codigo: 'BEMVINDO',
  desconto: { tipo: 'valor_fixo', valor: 500 },
  validoAte: '2026-11-30',
  subtotalMinimo: 3000,
  limiteUsos: 10,
  umUsoPorCliente: true,
  usosRealizados: 3,
  ativo: true,
};

export const cupomFrete: Cupom = {
  id: 'c2b2c3d4e5f6a7b8c9d0e1f2',
  codigo: 'FRETE2',
  desconto: { tipo: 'valor_fixo', valor: 250 },
  validoAte: null,
  subtotalMinimo: 0,
  limiteUsos: null,
  umUsoPorCliente: false,
  usosRealizados: 0,
  ativo: false,
};

export const cupomQuinzePorCento: Cupom = {
  id: 'c3b2c3d4e5f6a7b8c9d0e1f2',
  codigo: 'QUINZE',
  desconto: { tipo: 'percentual', valor: 15 },
  validoAte: null,
  subtotalMinimo: 0,
  limiteUsos: null,
  umUsoPorCliente: false,
  usosRealizados: 0,
  ativo: true,
};
