import type { Sessao } from '@/contratos';

import type { EstadoSessao } from './gerenciador-sessao';
import { guardarSessaoRecemCriada } from './sessao-recem-criada';

/** Para onde o login leva cada papel (seção 5.2 do ARQUITETURA.md). */
const DESTINO_POR_PAPEL = {
  lojista: '/painel',
  super_admin: '/admin',
} as const satisfies Record<Sessao['papel'], string>;

export type DestinoSessao = (typeof DESTINO_POR_PAPEL)[Sessao['papel']];

export function destinoDaSessao(sessao: Sessao): DestinoSessao {
  return DESTINO_POR_PAPEL[sessao.papel];
}

/**
 * Depois do login ou do cadastro: entrega a sessão do lojista ao provedor do painel, para ele
 * não renovar logo em seguida, e navega para o destino do papel. O Super Admin vai para
 * `/admin`, que não tem o provedor do painel, então nada é entregue.
 */
export function concluirEntrada(sessao: Sessao, navegar: (destino: DestinoSessao) => void): void {
  if (sessao.papel === 'lojista') {
    guardarSessaoRecemCriada(sessao);
  }
  navegar(destinoDaSessao(sessao));
}

/**
 * Para onde vai quem abriu o painel sem sessão de lojista: sem sessão, para o login; com
 * sessão de Super Admin, para a administração. Verificando ou lojista, fica.
 */
export function destinoForaDoPainel(estado: EstadoSessao): string | undefined {
  if (estado.situacao === 'encerrada') {
    return '/painel/entrar';
  }
  if (estado.situacao === 'ativa' && estado.sessao.papel !== 'lojista') {
    return destinoDaSessao(estado.sessao);
  }
  return undefined;
}
