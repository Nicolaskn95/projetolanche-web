import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CardapioDaLoja } from '@/componentes/cardapio/cardapio-da-loja';

import {
  cardapioFechadoSemLogo,
  cardapioLancheDoZe,
  cardapioSemCategorias,
} from '../../apoio/cardapio-publico';

function produto(nome: string) {
  return screen.getByRole('article', { name: nome });
}

describe('CardapioDaLoja (RF01)', () => {
  it('mostra no cabeçalho o nome e o logo da loja', () => {
    render(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

    const cabecalho = screen.getByRole('banner');
    expect(within(cabecalho).getByRole('heading', { level: 1, name: 'Lanche do Zé' })).toBeVisible();
    expect(within(cabecalho).getByRole('img', { name: 'Logo de Lanche do Zé' })).toHaveAttribute(
      'src',
      cardapioLancheDoZe.loja.logoUrl,
    );
  });

  it('sem logo, o cabeçalho não tem imagem', () => {
    render(<CardapioDaLoja cardapio={cardapioFechadoSemLogo} />);

    expect(within(screen.getByRole('banner')).queryByRole('img')).not.toBeInTheDocument();
  });

  it('mostra cada categoria, na ordem da API, com um atalho para ela', () => {
    render(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

    const titulos = screen.getAllByRole('heading', { level: 2 }).map((titulo) => titulo.textContent);
    expect(titulos).toEqual(['Lanches', 'Bebidas']);
    const atalhos = within(screen.getByRole('navigation', { name: 'Categorias' })).getAllByRole('link');
    expect(atalhos.map((atalho) => [atalho.textContent, atalho.getAttribute('href')])).toEqual([
      ['Lanches', '#categoria-65f1a2b3c4d5e6f708192a01'],
      ['Bebidas', '#categoria-65f1a2b3c4d5e6f708192a02'],
    ]);
    expect(screen.getByRole('region', { name: 'Lanches' })).toHaveAttribute(
      'id',
      'categoria-65f1a2b3c4d5e6f708192a01',
    );
  });

  it('mostra os produtos da categoria com foto, nome, descrição e preço', () => {
    render(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

    const lanches = screen.getByRole('region', { name: 'Lanches' });
    const nomes = within(lanches).getAllByRole('heading', { level: 3 }).map((nome) => nome.textContent);
    expect(nomes).toEqual(['X-Burguer', 'X-Bacon']);
    const xBurguer = produto('X-Burguer');
    expect(within(xBurguer).getByText(cardapioLancheDoZe.categorias[0].produtos[0].descricao)).toBeVisible();
    expect(within(xBurguer).getByText('R$ 24,90')).toBeVisible();
    expect(within(xBurguer).getByRole('img', { name: 'X-Burguer' })).toHaveAttribute(
      'src',
      cardapioLancheDoZe.categorias[0].produtos[0].fotoUrl,
    );
  });

  it('produto sem foto e sem descrição mostra só nome e preço', () => {
    render(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

    const refrigerante = produto('Refrigerante lata');
    expect(within(refrigerante).queryByRole('img')).not.toBeInTheDocument();
    expect(within(refrigerante).getByText('R$ 6,00')).toBeVisible();
    expect(refrigerante.querySelector('p:empty')).toBeNull();
  });

  it('produto esgotado aparece marcado e sem ação de adicionar', () => {
    render(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

    const xBacon = produto('X-Bacon');
    expect(within(xBacon).getByText('Esgotado')).toBeVisible();
    expect(within(xBacon).queryByRole('button')).not.toBeInTheDocument();
    expect(within(produto('X-Burguer')).queryByText('Esgotado')).not.toBeInTheDocument();
  });

  it('o produto esgotado tem o preço riscado e a foto apagada; o disponível, não', () => {
    render(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

    expect(within(produto('X-Bacon')).getByText('R$ 28,90')).toHaveClass('line-through');
    expect(within(produto('X-Bacon')).getByRole('img')).toHaveClass('grayscale');
    expect(within(produto('X-Burguer')).getByText('R$ 24,90')).not.toHaveClass('line-through');
    expect(within(produto('X-Burguer')).getByRole('img')).not.toHaveClass('grayscale');
  });

  it('as fotos da primeira categoria carregam já; as demais, ao chegar perto da tela', () => {
    const comFotoNaSegunda = {
      ...cardapioLancheDoZe,
      categorias: [cardapioLancheDoZe.categorias[1], cardapioLancheDoZe.categorias[0]],
    };
    render(<CardapioDaLoja cardapio={comFotoNaSegunda} />);

    expect(screen.getByRole('img', { name: 'X-Burguer' })).toHaveAttribute('loading', 'lazy');
    render(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);
    expect(screen.getAllByRole('img', { name: 'X-Burguer' })[1]).toHaveAttribute('loading', 'eager');
  });

  it('loja aberta diz que está aberta e não mostra aviso de fechada', () => {
    render(<CardapioDaLoja cardapio={cardapioLancheDoZe} />);

    expect(within(screen.getByRole('banner')).getByText('Aberta agora')).toBeVisible();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('com aberta: false indica que a loja está fechada (RF23)', () => {
    render(<CardapioDaLoja cardapio={cardapioFechadoSemLogo} />);

    expect(within(screen.getByRole('banner')).getByText('Fechada agora')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('A loja está fechada agora');
  });

  it('com uma só categoria mostra a categoria e o atalho, sem o estado vazio', () => {
    render(
      <CardapioDaLoja cardapio={{ ...cardapioLancheDoZe, categorias: [cardapioLancheDoZe.categorias[0]] }} />,
    );

    expect(screen.getByRole('region', { name: 'Lanches' })).toBeVisible();
    const atalhos = within(screen.getByRole('navigation', { name: 'Categorias' })).getAllByRole('link');
    expect(atalhos.map((atalho) => atalho.textContent)).toEqual(['Lanches']);
    expect(screen.queryByText('O cardápio ainda está vazio')).not.toBeInTheDocument();
  });

  it('cardápio sem categorias mostra o estado vazio, sem atalhos', () => {
    render(<CardapioDaLoja cardapio={cardapioSemCategorias} />);

    expect(screen.getByRole('heading', { level: 2, name: 'O cardápio ainda está vazio' })).toBeVisible();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
});
