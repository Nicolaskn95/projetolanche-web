import type { Sessao } from '@/contratos';

/** Para onde o login leva cada papel (seção 5.2 do ARQUITETURA.md). */
const DESTINO_POR_PAPEL = {
  lojista: '/painel',
  super_admin: '/admin',
} as const satisfies Record<Sessao['papel'], string>;

export type DestinoSessao = (typeof DESTINO_POR_PAPEL)[Sessao['papel']];

export function destinoDaSessao(sessao: Sessao): DestinoSessao {
  return DESTINO_POR_PAPEL[sessao.papel];
}
