import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CampoTexto } from '@/componentes/base/campo-texto';

describe('CampoTexto', () => {
  it('sem dica nem erro não aponta descrição e não fica inválido', () => {
    render(<CampoTexto rotulo="Nome" nome="nome" />);

    const campo = screen.getByLabelText('Nome');
    expect(campo).toHaveAttribute('name', 'nome');
    expect(campo).not.toHaveAttribute('aria-describedby');
    expect(campo).not.toHaveAttribute('aria-invalid');
  });

  it('liga a dica e o erro ao campo, nessa ordem, e marca o campo como inválido', () => {
    render(<CampoTexto rotulo="Senha" nome="senha" dica="Pelo menos 8." erro="Curta demais." />);

    const campo = screen.getByLabelText('Senha');
    expect(campo).toHaveAccessibleDescription('Pelo menos 8. Curta demais.');
    expect(campo).toHaveAttribute('aria-invalid', 'true');
  });
});
