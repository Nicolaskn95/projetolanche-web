import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LogoPagMenu } from '@/componentes/marca/logo-pagmenu';

describe('LogoPagMenu', () => {
  it('horizontal: uma imagem PagMenu, clara por padrão e escura quando o aparelho está no tema escuro', () => {
    const { container } = render(<LogoPagMenu variante="horizontal" className="h-8" />);

    const imagem = screen.getByRole('img', { name: 'PagMenu' });
    expect(imagem).toHaveAttribute('src', '/marca/pagmenu-logo.svg');
    expect(imagem).toHaveAttribute('width', '465');
    expect(imagem).toHaveAttribute('height', '120');
    expect(imagem).toHaveClass('h-8', 'w-auto');
    const escura = container.querySelector('source');
    expect(escura).toHaveAttribute('media', '(prefers-color-scheme: dark)');
    expect(escura).toHaveAttribute('srcset', '/marca/pagmenu-logo-fundo-escuro.svg');
  });

  it('ícone: um só nome PagMenu, com o ícone claro e, no tema escuro, o símbolo da logo para fundo escuro', () => {
    const { container } = render(<LogoPagMenu variante="icone" className="h-10" />);

    expect(screen.getAllByRole('img', { name: 'PagMenu' })).toHaveLength(1);
    const [clara, escura] = Array.from(container.querySelectorAll('img'));
    expect(clara).toHaveAttribute('src', '/marca/pagmenu-icone.svg');
    expect(clara).toHaveClass('dark:hidden');
    expect(escura).toHaveAttribute('src', '/marca/pagmenu-logo-fundo-escuro.svg');
    expect(escura).toHaveAttribute('alt', '');
  });
});
