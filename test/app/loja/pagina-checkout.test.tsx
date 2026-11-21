import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import PaginaCheckout from '@/app/[slug]/checkout/page';

import { chamadaFeita, configurarBaseApi, simularRespostasApi } from '../../apoio/api';
import { renderizarNaLoja } from '../../apoio/carrinho';
import { cardapioLancheDoZe, erroLojaNaoEncontrada } from '../../apoio/cardapio-publico';
vi.mock('next/navigation', async (importarOriginal) => ({
  ...(await importarOriginal<typeof import('next/navigation')>()),
  ...(await import('../../apoio/navegacao')).moduloNavegacaoSimulado,
}));

function parametros(slug: string) {
  return Promise.resolve({ slug });
}

describe('página /[slug]/checkout', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra o checkout da loja do slug pedido à API', async () => {
    const fetchSimulado = simularRespostasApi([200, cardapioLancheDoZe]);

    renderizarNaLoja(await PaginaCheckout({ params: parametros('lanche-do-ze') }));

    expect(chamadaFeita(fetchSimulado).url).toContain('/api/publico/lojas/lanche-do-ze/cardapio');
    expect(screen.getByRole('heading', { level: 1, name: 'Fechar pedido' })).toBeVisible();
    expect(screen.getByText('Lanche do Zé')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Cardápio' })).toHaveAttribute('href', '/lanche-do-ze');
  });

  it('slug sem loja vai para a página de loja inexistente (404)', async () => {
    simularRespostasApi([404, erroLojaNaoEncontrada]);

    await expect(PaginaCheckout({ params: parametros('sem-loja') })).rejects.toMatchObject({
      digest: 'NEXT_HTTP_ERROR_FALLBACK;404',
    });
  });
});
