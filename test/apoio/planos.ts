import type { Plano } from '@/contratos';

/** Planos no formato de `planoSchema`, na ordem de cadastro. */
export const planoBasico: Plano = {
  id: 'a1b2c3d4e5f6a7b8c9d0e1f2',
  nome: 'Básico',
  valorMensal: 4990,
  ativo: true,
  criadoEm: '2026-11-01T12:00:00.000Z',
};

export const planoCompleto: Plano = {
  id: 'a2b2c3d4e5f6a7b8c9d0e1f2',
  nome: 'Completo',
  valorMensal: 9900,
  ativo: false,
  criadoEm: '2026-11-02T12:00:00.000Z',
};
