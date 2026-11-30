import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import PaginaPrivacidade from '@/app/[slug]/privacidade/page';
import type { CardapioPublico } from '@/contratos';
import { TEXTO_POLITICA_PRIVACIDADE } from '@/contratos/comum/politica-privacidade';
import { preencherPolitica } from '@/utilitarios/politica-privacidade';

import { configurarBaseApi, simularRespostasApi } from '../../apoio/api';
import { renderizarNaLoja } from '../../apoio/carrinho';
import { cardapioLancheDoZe, erroLojaNaoEncontrada } from '../../apoio/cardapio-publico';
vi.mock('next/navigation', async (importarOriginal) => ({
  ...(await importarOriginal<typeof import('next/navigation')>()),
  ...(await import('../../apoio/navegacao')).moduloNavegacaoSimulado,
}));

function parametros(slug: string) {
  return Promise.resolve({ slug });
}

describe('página /[slug]/privacidade (RNF09)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra o texto da política com o nome e o telefone da loja, a data e a volta ao cardápio', async () => {
    simularRespostasApi([200, cardapioLancheDoZe]);

    renderizarNaLoja(await PaginaPrivacidade({ params: parametros('lanche-do-ze') }));

    expect(screen.getByRole('heading', { level: 1, name: 'Política de privacidade' })).toBeVisible();
    expect(screen.getByRole('heading', { level: 3, name: '1. Quem trata os seus dados' })).toBeVisible();
    expect(screen.getByText('Telefone da loja: (11) 98765-4321')).toBeVisible();
    expect(screen.getAllByText('Lanche do Zé').length).toBeGreaterThan(0);
    expect(screen.getByRole('table')).toBeVisible();
    expect(screen.getByText('Última atualização: 30/11/2026')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Cardápio' })).toHaveAttribute('href', '/lanche-do-ze');
    expect(document.body.textContent).not.toContain('{{');
  });

  it('o texto exibido é o da constante: cada parágrafo preenchido aparece', async () => {
    simularRespostasApi([200, cardapioLancheDoZe]);

    renderizarNaLoja(await PaginaPrivacidade({ params: parametros('lanche-do-ze') }));

    const pronto = preencherPolitica(TEXTO_POLITICA_PRIVACIDADE, { nome: 'Lanche do Zé', telefone: '11987654321' });
    const semMarcacao = pronto.replaceAll('**', '');
    const trecho = semMarcacao.split('\n').find((linha) => linha.startsWith('Não vendemos'));
    expect(trecho).toBeDefined();
    expect(document.body.textContent).toContain(trecho);
  });

  it('loja sem telefone mostra só o nome, sem a linha do telefone (E7-10 a)', async () => {
    const semTelefone: CardapioPublico = { ...cardapioLancheDoZe, loja: { ...cardapioLancheDoZe.loja, telefone: null } };
    simularRespostasApi([200, semTelefone]);

    renderizarNaLoja(await PaginaPrivacidade({ params: parametros('lanche-do-ze') }));

    expect(screen.queryByText(/Telefone da loja/u)).toBeNull();
    expect(screen.getByText(/A loja Lanche do Zé/u)).toBeVisible();
  });

  it('slug sem loja responde 404', async () => {
    simularRespostasApi([404, erroLojaNaoEncontrada]);

    await expect(PaginaPrivacidade({ params: parametros('sem-loja') })).rejects.toMatchObject({
      digest: 'NEXT_HTTP_ERROR_FALLBACK;404',
    });
  });
});
