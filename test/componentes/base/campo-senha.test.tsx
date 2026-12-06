import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CampoSenha } from '@/componentes/base/campo-senha';

describe('CampoSenha', () => {
  it('começa oculto e o botão oferece mostrar', () => {
    render(<CampoSenha rotulo="Senha" nome="senha" />);
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
    const botao = screen.getByRole('button', { name: 'Mostrar senha' });
    expect(botao).toHaveAttribute('aria-pressed', 'false');
    expect(botao).toHaveAttribute('type', 'button');
  });

  it('alterna entre mostrar e ocultar sem perder o texto', async () => {
    const usuario = userEvent.setup();
    render(<CampoSenha rotulo="Senha" nome="senha" />);
    await usuario.type(screen.getByLabelText('Senha'), 'abc123');
    await usuario.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    const campo = screen.getByLabelText('Senha');
    expect(campo).toHaveAttribute('type', 'text');
    expect(campo).toHaveValue('abc123');
    const botao = screen.getByRole('button', { name: 'Ocultar senha' });
    expect(botao).toHaveAttribute('aria-pressed', 'true');
    await usuario.click(botao);
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
  });

  it('o olho vem riscado enquanto a senha está oculta e aberto quando visível', async () => {
    const usuario = userEvent.setup();
    render(<CampoSenha rotulo="Senha" nome="senha" />);
    const tracos = () => screen.getByRole('button').querySelectorAll('path').length;
    expect(tracos()).toBe(2);
    await usuario.click(screen.getByRole('button'));
    expect(tracos()).toBe(1);
  });

  it('alterna pelo teclado e não envia o formulário', async () => {
    const usuario = userEvent.setup();
    const aoEnviar = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    render(
      <form onSubmit={aoEnviar}>
        <CampoSenha rotulo="Senha" nome="senha" />
      </form>,
    );
    await usuario.tab();
    await usuario.tab();
    expect(screen.getByRole('button', { name: 'Mostrar senha' })).toHaveFocus();
    await usuario.keyboard('{Enter}');
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'text');
    await usuario.keyboard(' ');
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
    expect(aoEnviar).not.toHaveBeenCalled();
  });

  it('mantém autocomplete, erro e aria-describedby', () => {
    render(<CampoSenha rotulo="Senha" nome="senha" autoComplete="new-password" erro="Muito curta" />);
    const campo = screen.getByLabelText('Senha');
    expect(campo).toHaveAttribute('autocomplete', 'new-password');
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo).toHaveAccessibleDescription('Muito curta');
  });
});
