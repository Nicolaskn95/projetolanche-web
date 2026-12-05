import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SecaoComoFunciona } from '@/componentes/site/secao-como-funciona';

describe('SecaoComoFunciona', () => {
  it('exibe a seção com os três passos do fluxo de pedido', () => {
    const { container } = render(<SecaoComoFunciona />);

    expect(container.querySelector('#como-funciona')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Como funciona' })).toBeInTheDocument();

    expect(screen.getByRole('heading', { level: 3, name: /Link direto no celular/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: /PIX, dinheiro ou cartão na entrega/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: /Painel Kanban e aviso no WhatsApp/i })).toBeInTheDocument();
  });
});
