import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CampoNumeroEndereco } from '@/componentes/base/campo-numero-endereco';

function FormularioComNumero({ valorInicial }: { readonly valorInicial?: string }) {
  return (
    <form aria-label="Endereço">
      <CampoNumeroEndereco rotulo="Número" nome="numero" valorInicial={valorInicial} />
    </form>
  );
}

const dadosDoFormulario = () =>
  Object.fromEntries(new FormData(screen.getByRole<HTMLFormElement>('form', { name: 'Endereço' })) as unknown as Iterable<[string, string]>);

describe('CampoNumeroEndereco', () => {
  it('aceita só dígitos, até 10', async () => {
    render(<FormularioComNumero />);

    await userEvent.type(screen.getByLabelText('Número'), '12a-3b45678901');

    expect(screen.getByLabelText('Número')).toHaveValue('1234567890');
    expect(dadosDoFormulario()).toEqual({ numero: '1234567890' });
  });

  it('marcar "Sem número" esvazia e desabilita o campo e o formulário recebe S/N', async () => {
    render(<FormularioComNumero valorInicial="250" />);

    await userEvent.click(screen.getByRole('checkbox', { name: 'Sem número' }));

    expect(screen.getByLabelText('Número')).toBeDisabled();
    expect(screen.getByLabelText('Número')).toHaveValue('');
    expect(dadosDoFormulario()).toEqual({ numero: 'S/N' });
  });

  it('desmarcar devolve o campo vazio e habilitado, sem S/N no formulário', async () => {
    render(<FormularioComNumero valorInicial="S/N" />);
    expect(screen.getByRole('checkbox', { name: 'Sem número' })).toBeChecked();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Sem número' }));

    expect(screen.getByLabelText('Número')).toBeEnabled();
    expect(screen.getByLabelText('Número')).toHaveValue('');
    expect(dadosDoFormulario()).toEqual({ numero: '' });
  });

  it('número gravado fora do formato volta vazio; dígitos ficam', () => {
    const { unmount } = render(<FormularioComNumero valorInicial="12-B" />);
    expect(screen.getByLabelText('Número')).toHaveValue('');
    expect(screen.getByRole('checkbox', { name: 'Sem número' })).not.toBeChecked();
    unmount();

    render(<FormularioComNumero valorInicial="1500" />);
    expect(screen.getByLabelText('Número')).toHaveValue('1500');
  });

  it('avisa o formulário que controla o valor', async () => {
    const aoMudar = vi.fn();
    render(<CampoNumeroEndereco rotulo="Número" nome="numero" valor="" aoMudar={aoMudar} />);

    await userEvent.type(screen.getByLabelText('Número'), '7');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Sem número' }));

    expect(aoMudar).toHaveBeenNthCalledWith(1, '7');
    expect(aoMudar).toHaveBeenNthCalledWith(2, 'S/N');
  });

  it('mostra o erro no campo', () => {
    render(<CampoNumeroEndereco rotulo="Número" nome="numero" erro="Informe o número." />);

    expect(screen.getByLabelText('Número')).toHaveAccessibleDescription('Informe o número.');
  });
});
