import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FormularioRecuperarSenha } from '@/componentes/painel/formulario-recuperar-senha';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../../apoio/api';
import { respostaErro } from '../../apoio/autenticacao';

async function pedirLink(email: string) {
  await userEvent.type(screen.getByLabelText('E-mail'), email);
  await userEvent.click(screen.getByRole('button', { name: 'Enviar link' }));
}

describe('FormularioRecuperarSenha', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('pede o link pelo e-mail e troca o formulário pela confirmação, com o foco nela', async () => {
    const fetchSimulado = simularRespostasApi([204]);
    render(<FormularioRecuperarSenha />);

    await pedirLink('  ze@lanche.com ');

    const confirmacao = await screen.findByRole('region', { name: 'Confira seu e-mail' });
    expect(confirmacao).toHaveFocus();
    expect(confirmacao).toHaveTextContent('O link vale por 1 hora.');
    expect(screen.queryByLabelText('E-mail')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para entrar' })).toHaveAttribute('href', '/painel/entrar');
    const { url, opcoes } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/autenticacao/recuperacao-senha`);
    expect(JSON.parse(String(opcoes.body))).toEqual({ email: 'ze@lanche.com' });
  });

  it.each(['ze@lanche.com', 'ninguem@lugar.nenhum'])(
    'mostra a mesma confirmação, sem repetir o e-mail, para %s',
    async (email) => {
      simularRespostasApi([204]);
      render(<FormularioRecuperarSenha />);

      await pedirLink(email);

      const confirmacao = await screen.findByRole('region', { name: 'Confira seu e-mail' });
      expect(confirmacao).toHaveTextContent(
        'Se houver uma conta com esse e-mail, você vai receber um link para criar uma senha nova. O link vale por 1 hora.',
      );
      expect(confirmacao).not.toHaveTextContent(email);
    },
  );

  it('com e-mail inválido não envia e mostra o erro no campo, com o foco nele', async () => {
    const fetchSimulado = simularRespostasApi();
    render(<FormularioRecuperarSenha />);

    await pedirLink('ze');

    expect(fetchSimulado).not.toHaveBeenCalled();
    expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('E-mail inválido.');
    expect(screen.getByLabelText('E-mail')).toHaveFocus();
  });

  it('com LIMITE_REQUISICOES mostra a mensagem da API e deixa tentar de novo', async () => {
    simularRespostasApi([429, respostaErro('LIMITE_REQUISICOES', 'Muitas tentativas.')]);
    render(<FormularioRecuperarSenha />);

    await pedirLink('ze@lanche.com');

    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas.');
    expect(screen.getByRole('button', { name: 'Enviar link' })).toBeEnabled();
    expect(screen.queryByRole('region', { name: 'Confira seu e-mail' })).not.toBeInTheDocument();
  });

  it('envia pelo teclado e trava o botão enquanto espera a resposta', async () => {
    let responder: (resposta: Response) => void = () => undefined;
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((r) => (responder = r))));
    render(<FormularioRecuperarSenha />);

    await userEvent.type(screen.getByLabelText('E-mail'), 'ze@lanche.com{Enter}');

    expect(await screen.findByRole('button', { name: 'Enviando…' })).toBeDisabled();
    responder(new Response(null, { status: 204 }));
    expect(await screen.findByRole('region', { name: 'Confira seu e-mail' })).toBeVisible();
  });

  it('oferece a volta para entrar antes de enviar', () => {
    render(<FormularioRecuperarSenha />);

    expect(screen.getByRole('link', { name: 'Voltar para entrar' })).toHaveAttribute('href', '/painel/entrar');
  });
});
