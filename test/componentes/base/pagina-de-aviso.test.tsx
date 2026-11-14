import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { criarPaginaDeAviso, PaginaDeAviso } from '@/componentes/base/pagina-de-aviso';

describe('PaginaDeAviso', () => {
  it('mostra o título, a explicação e o caminho de volta ao início', () => {
    render(<PaginaDeAviso titulo="Loja não encontrada" descricao="Confira o link." />);

    expect(screen.getByRole('heading', { level: 1, name: 'Loja não encontrada' })).toBeVisible();
    expect(screen.getByText('Confira o link.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Voltar para o início' })).toHaveAttribute('href', '/');
  });
});

describe('criarPaginaDeAviso', () => {
  it('cria a página de uma rota já com o título e a explicação', () => {
    const Pagina = criarPaginaDeAviso({ titulo: 'Painel da loja', descricao: 'Em breve.' });

    render(<Pagina />);

    expect(screen.getByRole('heading', { level: 1, name: 'Painel da loja' })).toBeVisible();
    expect(screen.getByText('Em breve.')).toBeVisible();
  });
});
