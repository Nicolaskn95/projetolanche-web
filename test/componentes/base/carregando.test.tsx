import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Carregando } from '@/componentes/base/carregando';

describe('Carregando', () => {
  it('mostra a animação e anuncia o que está carregando; com menos movimento, só o texto', () => {
    const { container } = render(<Carregando texto="Carregando os pedidos…" className="extra" />);

    expect(screen.getByRole('status')).toHaveTextContent('Carregando os pedidos…');
    expect(screen.getByRole('status')).toHaveClass('extra');
    const imagem = container.querySelector('img')!;
    expect(imagem).toHaveAttribute('alt', '');
    expect(imagem).toHaveClass('motion-reduce:hidden');
    expect(screen.getByText('Carregando os pedidos…')).toHaveClass('sr-only', 'motion-reduce:not-sr-only');
  });

  it('o desenho existe, traz o "Carregando..." e não tem script nem endereço externo', () => {
    const arquivo = path.join(process.cwd(), 'public/marca/carregando.svg');
    expect(existsSync(arquivo)).toBe(true);
    const svg = readFileSync(arquivo, 'utf8');

    expect(svg).toContain('>Carregando...</text>');
    expect(svg).not.toMatch(/<script|<foreignObject|\bhref=|\son\w+=/u);
  });
});
