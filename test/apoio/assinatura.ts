import type { AssinaturaLoja, ListaPlanosDisponiveis } from '@/contratos';

/** Assinaturas no formato de `assinaturaLojaSchema`. */
export const assinaturaEmTeste: AssinaturaLoja = {
  situacaoLoja: 'teste',
  situacao: 'sem_assinatura',
  // 05/12/2026 00:30 em São Paulo; em UTC já é o dia 05.
  fimTeste: '2026-12-05T03:30:00.000Z',
  plano: null,
  proximaCobrancaEm: null,
};

export const assinaturaAutorizada: AssinaturaLoja = {
  situacaoLoja: 'ativa',
  situacao: 'autorizada',
  fimTeste: '2026-11-10T15:00:00.000Z',
  plano: { id: 'b1b2c3d4e5f6a7b8c9d0e1f2', nome: 'Básico', valorMensal: 4990 },
  proximaCobrancaEm: '2026-12-05T15:00:00.000Z',
};

export const planosDisponiveis: ListaPlanosDisponiveis = {
  planos: [
    { id: 'b1b2c3d4e5f6a7b8c9d0e1f2', nome: 'Básico', valorMensal: 4990 },
    { id: 'b2b2c3d4e5f6a7b8c9d0e1f2', nome: 'Completo', valorMensal: 9990 },
  ],
};
