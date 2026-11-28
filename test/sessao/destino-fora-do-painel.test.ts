import { describe, expect, it } from 'vitest';

import { destinoForaDaAdministracao, destinoForaDoPainel } from '@/sessao/destino-da-sessao';

import { sessaoLojista, sessaoSuperAdmin } from '../apoio/autenticacao';

describe('destinoForaDoPainel', () => {
  it.each([
    ['verificando', { situacao: 'verificando', semConexao: false } as const, undefined],
    ['com sessão de lojista', { situacao: 'ativa', sessao: sessaoLojista, semConexao: false } as const, undefined],
    ['sem sessão', { situacao: 'encerrada' } as const, '/painel/entrar'],
    ['com sessão de Super Admin', { situacao: 'ativa', sessao: sessaoSuperAdmin, semConexao: false } as const, '/admin'],
  ])('%s leva a %s', (_caso, estado, destino) => {
    expect(destinoForaDoPainel(estado)).toBe(destino);
  });
});

describe('destinoForaDaAdministracao', () => {
  it.each([
    ['verificando', { situacao: 'verificando', semConexao: false } as const, undefined],
    ['com sessão de Super Admin', { situacao: 'ativa', sessao: sessaoSuperAdmin, semConexao: false } as const, undefined],
    ['sem sessão', { situacao: 'encerrada' } as const, '/painel/entrar'],
    ['com sessão de lojista', { situacao: 'ativa', sessao: sessaoLojista, semConexao: false } as const, '/painel'],
  ])('%s leva a %s', (_caso, estado, destino) => {
    expect(destinoForaDaAdministracao(estado)).toBe(destino);
  });
});
