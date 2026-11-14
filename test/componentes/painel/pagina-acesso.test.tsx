import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { criarPaginaAcesso } from '@/componentes/painel/pagina-acesso';

describe('criarPaginaAcesso', () => {
  it('mostra o título, a frase de abertura e o formulário da tela', () => {
    const Pagina = criarPaginaAcesso({
      titulo: 'Entrar no painel',
      descricao: 'Use o e-mail.',
      Formulario: () => <form aria-label="formulário de teste" />,
    });

    render(<Pagina />);

    expect(screen.getByRole('heading', { level: 1, name: 'Entrar no painel' })).toBeVisible();
    expect(screen.getByText('Use o e-mail.')).toBeVisible();
    expect(screen.getByRole('form', { name: 'formulário de teste' })).toBeInTheDocument();
  });
});
