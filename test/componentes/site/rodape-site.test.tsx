import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RodapeSite } from '@/componentes/site/rodape-site';

describe('RodapeSite', () => {
  it('mostra o nome PagMenu, texto de contato e os links de cadastro e entrada', () => {
    render(<RodapeSite />);

    expect(screen.getByText('PagMenu')).toBeInTheDocument();
    expect(
      screen.getByText(/Cardápio digital e painel de pedidos para lanchonetes/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Contato comercial em breve/i)).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Criar a conta da loja' })).toHaveAttribute(
      'href',
      '/painel/cadastro',
    );
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/painel/entrar');
  });
});
