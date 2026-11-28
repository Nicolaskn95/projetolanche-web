import type { ListaLojasAdmin, LojaAdmin } from '@/contratos';

/** Lojas no formato de `lojaAdminSchema`. */
export const lojaDoZe: LojaAdmin = {
  id: 'a1b2c3d4e5f6a7b8c9d0e1f2',
  nome: 'Lanchonete do Zé',
  slug: 'lanchonete-do-ze',
  // 21/11/2026 00:30 em São Paulo; em UTC já é o dia 21.
  criadoEm: '2026-11-21T03:30:00.000Z',
  situacao: 'ativa',
  bloqueadaPeloSuperAdmin: false,
  lojista: { nome: 'José Almeida', email: 'ze@exemplo.com' },
  assinatura: {
    situacao: 'autorizada',
    fimTeste: '2026-11-10T15:00:00.000Z',
    plano: { id: 'b1b2c3d4e5f6a7b8c9d0e1f2', nome: 'Básico', valorMensal: 4990 },
    proximaCobrancaEm: '2026-12-05T02:00:00.000Z',
  },
};

export const lojaEmTeste: LojaAdmin = {
  id: 'a2b2c3d4e5f6a7b8c9d0e1f2',
  nome: 'Pastelaria da Ana',
  slug: 'pastelaria-da-ana',
  criadoEm: '2026-11-15T15:00:00.000Z',
  situacao: 'teste',
  bloqueadaPeloSuperAdmin: false,
  lojista: { nome: 'Ana Costa', email: 'ana@exemplo.com' },
  assinatura: {
    situacao: 'sem_assinatura',
    fimTeste: '2026-11-29T02:30:00.000Z',
    plano: null,
    proximaCobrancaEm: null,
  },
};

export const CURSOR_LOJAS = 'cursor-lojas_2';

export const listaLojasAdmin: ListaLojasAdmin = { lojas: [lojaDoZe, lojaEmTeste], proximoCursor: null };
