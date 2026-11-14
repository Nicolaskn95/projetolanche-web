import { describe, expect, it } from 'vitest';

import { destinoDaSessao } from '@/sessao/destino-da-sessao';

import { sessaoLojista, sessaoSuperAdmin } from '../apoio/autenticacao';

describe('destinoDaSessao', () => {
  it('leva o lojista ao painel', () => {
    expect(destinoDaSessao(sessaoLojista)).toBe('/painel');
  });

  it('leva o Super Admin à administração', () => {
    expect(destinoDaSessao(sessaoSuperAdmin)).toBe('/admin');
  });
});
