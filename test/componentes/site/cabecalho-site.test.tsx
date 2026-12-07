import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CabecalhoSite } from '@/componentes/site/cabecalho-site';

describe('CabecalhoSite', () => {
  it('mostra a marca PagMenu, as âncoras de navegação e os links de cadastro e entrada', () => {
    render(<CabecalhoSite />);

    const marca = screen.getByRole('link', { name: 'PagMenu' });
    expect(marca).toHaveAttribute('href', '#topo');
    expect(within(marca).getByRole('img', { name: 'PagMenu' })).toHaveAttribute('src', '/marca/pagmenu-logo.svg');

    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });
    expect(nav).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Como funciona' })).toHaveAttribute(
      'href',
      '#como-funciona',
    );
    expect(screen.getByRole('link', { name: 'O que a loja ganha' })).toHaveAttribute(
      'href',
      '#recursos',
    );
    expect(screen.getByRole('link', { name: 'Exemplo' })).toHaveAttribute('href', '#demonstracao');
    expect(screen.getByRole('link', { name: 'Planos' })).toHaveAttribute('href', '#planos');

    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/painel/entrar');
    expect(screen.getByRole('link', { name: 'Criar a conta da loja' })).toHaveAttribute(
      'href',
      '/painel/cadastro',
    );
  });
});
