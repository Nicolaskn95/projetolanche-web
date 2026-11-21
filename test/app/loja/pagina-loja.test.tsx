import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import LayoutLoja, { generateMetadata } from '@/app/[slug]/layout';
import PaginaLoja from '@/app/[slug]/page';
import { linhaDoItem, novoCarrinho } from '@/carrinho/carrinho';

import { chamadaFeita, configurarBaseApi, simularRespostasApi } from '../../apoio/api';
import { renderizarNaLoja } from '../../apoio/carrinho';
import {
  cardapioFechadoSemLogo,
  cardapioLancheDoZe,
  erroLojaNaoEncontrada,
  produtoRefrigerante,
} from '../../apoio/cardapio-publico';

const CHAVE = '3b241101-e2bb-4255-8caf-4136c566a962';

const URL_SITE = 'https://cardapio.exemplo.com.br';

function parametros(slug: string) {
  return Promise.resolve({ slug });
}

describe('página /[slug] (RF01)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra o cardápio do slug pedido à API', async () => {
    const fetchSimulado = simularRespostasApi([200, cardapioLancheDoZe]);

    renderizarNaLoja(await PaginaLoja({ params: parametros('lanche-do-ze') }));

    expect(chamadaFeita(fetchSimulado).url).toContain('/api/publico/lojas/lanche-do-ze/cardapio');
    expect(screen.getByRole('heading', { level: 1, name: 'Lanche do Zé' })).toBeVisible();
    expect(screen.getByRole('article', { name: 'X-Burguer' })).toBeVisible();
  });

  it('slug sem loja vai para a página de loja inexistente (404)', async () => {
    simularRespostasApi([404, erroLojaNaoEncontrada]);

    await expect(PaginaLoja({ params: parametros('sem-loja') })).rejects.toMatchObject({
      digest: 'NEXT_HTTP_ERROR_FALLBACK;404',
    });
  });
});

describe('layout /[slug] (RF12, RNF07)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('escreve a cor da loja nas variáveis do tema, no HTML do servidor', async () => {
    simularRespostasApi([200, cardapioFechadoSemLogo]);

    const { container } = render(
      await LayoutLoja({ params: parametros('lanche-do-ze'), children: <p>conteúdo</p> }),
    );

    expect(container.querySelector('style')).toHaveTextContent(
      ':root{--cor-principal:#FACC15;--cor-principal-contraste:#000000}',
    );
    expect(screen.getByText('conteúdo')).toBeVisible();
  });

  it('dá às páginas da loja o carrinho guardado para o slug dela (RF03)', async () => {
    simularRespostasApi([200, cardapioLancheDoZe], [200, cardapioLancheDoZe]);
    localStorage.setItem(
      'projetolanche:carrinho:lanche-do-ze',
      JSON.stringify({ ...novoCarrinho(CHAVE), itens: [linhaDoItem(produtoRefrigerante, {}, 'refri')] }),
    );

    const pagina = await PaginaLoja({ params: parametros('lanche-do-ze') });
    render(await LayoutLoja({ params: parametros('lanche-do-ze'), children: pagina }));

    expect(screen.getByRole('button', { name: /^Ver carrinho/u })).toHaveAccessibleName(/1 item R\$\s6,00$/u);
  });

  it('sem loja, mostra o conteúdo com o tema padrão', async () => {
    simularRespostasApi([404, erroLojaNaoEncontrada]);

    const { container } = render(
      await LayoutLoja({ params: parametros('sem-loja'), children: <p>não encontrada</p> }),
    );

    expect(container.querySelector('style')).toBeNull();
    expect(screen.getByText('não encontrada')).toBeVisible();
  });
});

describe('metadados /[slug] (RNF15)', () => {
  beforeEach(() => {
    configurarBaseApi();
    vi.stubEnv('NEXT_PUBLIC_URL_SITE', URL_SITE);
  });

  it('a prévia de link leva o nome e o logo da loja', async () => {
    simularRespostasApi([200, cardapioLancheDoZe]);

    const metadados = await generateMetadata({ params: parametros('lanche-do-ze') });

    expect(metadados.openGraph).toMatchObject({
      title: 'Lanche do Zé',
      url: '/lanche-do-ze',
      images: [{ url: cardapioLancheDoZe.loja.logoUrl }],
    });
    expect(metadados.metadataBase).toEqual(new URL(URL_SITE));
  });

  it('sem loja, o título diz que a loja não foi encontrada', async () => {
    simularRespostasApi([404, erroLojaNaoEncontrada]);

    await expect(generateMetadata({ params: parametros('sem-loja') })).resolves.toEqual({
      title: 'Loja não encontrada',
    });
  });
});
