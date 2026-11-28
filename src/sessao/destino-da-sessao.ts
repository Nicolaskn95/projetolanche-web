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
 * Para onde vai quem abriu uma área restrita a um papel: sem sessão, para o login; com sessão
 * de outro papel, para a área desse papel. Verificando ou com o papel certo, fica.
 */
function destinoForaDaArea(estado: EstadoSessao, papel: Sessao['papel']): string | undefined {
  if (estado.situacao === 'encerrada') {
    return '/painel/entrar';
  }
  if (estado.situacao === 'ativa' && estado.sessao.papel !== papel) {
    return destinoDaSessao(estado.sessao);
  }
  return undefined;
}

/** Painel do lojista: o Super Admin vai para a administração. */
export function destinoForaDoPainel(estado: EstadoSessao): string | undefined {
  return destinoForaDaArea(estado, 'lojista');
}

/** Administração: o lojista vai para o painel. */
export function destinoForaDaAdministracao(estado: EstadoSessao): string | undefined {
  return destinoForaDaArea(estado, 'super_admin');
}
