import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SecaoDemonstracao } from '@/componentes/site/secao-demonstracao';

describe('SecaoDemonstracao', () => {
  it('exibe o convite para ver o cardápio de exemplo e criar a conta da loja', () => {
    const { container } = render(<SecaoDemonstracao />);

    expect(container.querySelector('#demonstracao')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Exemplo de cardápio' }),
    ).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Ver cardápio de exemplo' })).toHaveAttribute(
      'href',
      '/lanchonete-exemplo',
    );
    expect(screen.getByRole('link', { name: 'Criar a conta da loja' })).toHaveAttribute(
      'href',
      '/painel/cadastro',
    );
  });
});
