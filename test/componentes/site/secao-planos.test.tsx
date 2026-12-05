import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SecaoPlanos } from '@/componentes/site/secao-planos';

describe('SecaoPlanos', () => {
  it('exibe o preço de inauguração de R$ 19,90 e o valor regular de R$ 49,90', () => {
    const { container } = render(<SecaoPlanos />);

    expect(container.querySelector('#planos')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Planos' })).toBeInTheDocument();
    expect(screen.getByText('R$ 19,90')).toBeInTheDocument();
    expect(screen.getByText(/depois R\$ 49,90\/mês/i)).toBeInTheDocument();
    expect(screen.getByText(/7 dias de teste grátis/i)).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Criar a conta da loja' })).toHaveAttribute(
      'href',
      '/painel/cadastro',
    );
  });
});
