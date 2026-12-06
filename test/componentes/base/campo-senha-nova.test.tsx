import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { REGRAS_FORCA_SENHA } from '@/contratos';
import { CampoSenhaNova } from '@/componentes/base/campo-senha-nova';

function itemDe(rotulo: string) {
  return screen.getByText(rotulo).closest('li') as HTMLElement;
}

function atendido(rotulo: string) {
  return within(itemDe(rotulo)).queryByText('Atendido') !== null;
}

describe('CampoSenhaNova', () => {
  it('lista os critérios do contrato, na ordem, todos pendentes', () => {
    render(<CampoSenhaNova rotulo="Senha" nome="senha" />);
    const itens = screen.getAllByRole('listitem').map((item) => item.textContent);
    expect(itens).toHaveLength(REGRAS_FORCA_SENHA.length);
    REGRAS_FORCA_SENHA.forEach((regra, indice) => expect(itens[indice]).toContain(regra.rotulo));
    REGRAS_FORCA_SENHA.forEach((regra) => expect(atendido(regra.rotulo)).toBe(false));
  });

  it('marca e desmarca cada critério enquanto digita, com texto além do ícone', async () => {
    const usuario = userEvent.setup();
    render(<CampoSenhaNova rotulo="Senha" nome="senha" />);
    const campo = screen.getByLabelText('Senha');

    await usuario.type(campo, 'a');
    expect(atendido('Uma letra minúscula')).toBe(true);
    expect(atendido('Uma letra maiúscula')).toBe(false);
    expect(within(itemDe('Uma letra maiúscula')).getByText('Pendente')).toBeInTheDocument();

    await usuario.type(campo, 'B1');
    expect(atendido('Uma letra maiúscula')).toBe(true);
    expect(atendido('Um número')).toBe(true);
    expect(atendido('Pelo menos 8 caracteres')).toBe(false);

    await usuario.type(campo, 'cdefg');
    expect(atendido('Pelo menos 8 caracteres')).toBe(true);

    await usuario.clear(campo);
    REGRAS_FORCA_SENHA.forEach((regra) => expect(atendido(regra.rotulo)).toBe(false));
  });

  it('conta maiúscula acentuada', async () => {
    render(<CampoSenhaNova rotulo="Senha" nome="senha" />);
    await userEvent.type(screen.getByLabelText('Senha'), 'É');
    expect(atendido('Uma letra maiúscula')).toBe(true);
    expect(atendido('Uma letra minúscula')).toBe(false);
  });

  it('anuncia só o critério que mudou, em região educada', async () => {
    const usuario = userEvent.setup();
    render(<CampoSenhaNova rotulo="Senha" nome="senha" />);
    const regiao = screen.getByRole('status');
    expect(regiao).toHaveAttribute('aria-live', 'polite');
    expect(regiao).toHaveTextContent('');

    await usuario.type(screen.getByLabelText('Senha'), 'a');
    expect(regiao).toHaveTextContent('Atendido: Uma letra minúscula');
    expect(regiao).not.toHaveTextContent('maiúscula');

    await usuario.type(screen.getByLabelText('Senha'), 'b');
    expect(regiao).toHaveTextContent('');

    await usuario.clear(screen.getByLabelText('Senha'));
    expect(regiao).toHaveTextContent('Pendente: Uma letra minúscula');
  });

  it('mantém erro, dica e olho do campo de senha', async () => {
    render(<CampoSenhaNova rotulo="Senha" nome="senha" erro="A senha deve ter um número." />);
    expect(screen.getByLabelText('Senha')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('button', { name: 'Mostrar senha' })).toBeInTheDocument();
  });
});
