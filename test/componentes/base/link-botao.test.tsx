import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LinkBotao } from '@/componentes/base/link-botao';

describe('LinkBotao', () => {
  it('é um link com a aparência do botão primário, ou do secundário quando pedido', () => {
    render(
      <>
        <LinkBotao href="/painel/cadastro">Criar</LinkBotao>
        <LinkBotao href="/painel/entrar" variante="secundario">
          Entrar
        </LinkBotao>
      </>,
    );

    expect(screen.getByRole('link', { name: 'Criar' })).toHaveAttribute('href', '/painel/cadastro');
    expect(screen.getByRole('link', { name: 'Criar' })).toHaveClass('bg-texto');
    expect(screen.getByRole('link', { name: 'Entrar' })).not.toHaveClass('bg-texto');
  });
});
