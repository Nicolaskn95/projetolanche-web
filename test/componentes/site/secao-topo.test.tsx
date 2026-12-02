import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SecaoTopo } from '@/componentes/site/secao-topo';

describe('SecaoTopo', () => {
  it('exibe o título principal em h1, a descrição e os botões de cadastro e entrada', () => {
    const { container } = render(<SecaoTopo />);

    expect(container.querySelector('#topo')).toBeInTheDocument();

    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toHaveTextContent(/Seu cardápio digital no link da loja/i);

    expect(
      screen.getByText(/O cliente monta o pedido pelo celular e paga na hora ou na entrega/i),
    ).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Criar a conta da loja' })).toHaveAttribute(
      'href',
      '/painel/cadastro',
    );
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/painel/entrar');
    expect(screen.getByLabelText('Nome da lanchonete')).toBeInTheDocument();
  });
});
