import { describe, expect, it } from 'vitest';

import { destinoForaDoPainel } from '@/sessao/destino-da-sessao';

import { sessaoLojista, sessaoSuperAdmin } from '../apoio/autenticacao';

describe('destinoForaDoPainel', () => {
  it.each([
    ['verificando', { situacao: 'verificando' } as const, undefined],
    ['com sessão de lojista', { situacao: 'ativa', sessao: sessaoLojista } as const, undefined],
    ['sem sessão', { situacao: 'encerrada' } as const, '/painel/entrar'],
    ['com sessão de Super Admin', { situacao: 'ativa', sessao: sessaoSuperAdmin } as const, '/admin'],
  ])('%s leva a %s', (_caso, estado, destino) => {
    expect(destinoForaDoPainel(estado)).toBe(destino);
  });
});
