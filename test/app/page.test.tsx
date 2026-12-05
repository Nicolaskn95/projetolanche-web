import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import PaginaInicial, { metadata } from '@/app/page';

const ROTAS_PERMITIDAS = new Set([
  '#topo',
  '#como-funciona',
  '#recursos',
  '#demonstracao',
  '#planos',
  '/painel/cadastro',
  '/painel/entrar',
  '/lanchonete-exemplo',
]);

describe('PaginaInicial', () => {
  it('define metadados de título, descrição e Open Graph', () => {
    expect(metadata.title).toBe('PagMenu — Cardápio digital para lanchonetes');
    expect(metadata.description).toEqual(expect.stringContaining('cardápio digital'));
    expect(metadata.openGraph).toEqual(
      expect.objectContaining({
        title: 'PagMenu — Cardápio digital para lanchonetes',
        type: 'website',
      }),
    );
  });

  it('renderiza um único h1, todas as seções e apenas links para rotas válidas ou âncoras', () => {
    const { container } = render(<PaginaInicial />);

    const h1s = screen.getAllByRole('heading', { level: 1 });
    expect(h1s).toHaveLength(1);

    expect(container.querySelector('#topo')).toBeInTheDocument();
    expect(container.querySelector('#como-funciona')).toBeInTheDocument();
    expect(container.querySelector('#recursos')).toBeInTheDocument();
    expect(container.querySelector('#demonstracao')).toBeInTheDocument();
    expect(container.querySelector('#planos')).toBeInTheDocument();

    const links = screen.getAllByRole('link');
    for (const link of links) {
      const href = link.getAttribute('href');
      expect(href).not.toBeNull();
      expect(ROTAS_PERMITIDAS.has(href!)).toBe(true);
    }

    const imagens = container.querySelectorAll('img');
    for (const img of imagens) {
      expect(img.getAttribute('alt')?.trim()).not.toBe('');
    }
  });
});
