import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FormularioRedefinirSenha } from '@/componentes/painel/formulario-redefinir-senha';
import { retirarSessaoRecemCriada } from '@/sessao/sessao-recem-criada';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../../apoio/api';
import { respostaErro } from '../../apoio/autenticacao';
import { roteadorSimulado } from '../../apoio/navegacao';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);

async function salvar(novaSenha: string) {
  await userEvent.type(screen.getByLabelText('Nova senha'), novaSenha);
  await userEvent.click(screen.getByRole('button', { name: 'Salvar nova senha' }));
}

function esperarLinkInvalido(mensagem: string) {
  const quadro = screen.getByRole('region', { name: 'Este link não vale mais' });
  expect(quadro).toHaveFocus();
  expect(quadro).toHaveTextContent(mensagem);
  expect(screen.getByRole('link', { name: 'Pedir outro link' })).toHaveAttribute(
    'href',
    '/painel/recuperar-senha',
  );
  expect(screen.queryByLabelText('Nova senha')).not.toBeInTheDocument();
}

describe('FormularioRedefinirSenha', () => {
  beforeEach(() => {
    configurarBaseApi();
    roteadorSimulado.replace.mockReset();
    retirarSessaoRecemCriada();
  });

  it('salva a nova senha com o token do link e leva ao login, sem iniciar sessão', async () => {
    const fetchSimulado = simularRespostasApi([204]);
    render(<FormularioRedefinirSenha token="token-do-link" />);

    await salvar(' Senha nova forte 1 ');

    await vi.waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalledWith('/painel/entrar'));
    expect(fetchSimulado).toHaveBeenCalledTimes(1);
    const { url, opcoes } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/autenticacao/redefinicao-senha`);
    expect(JSON.parse(String(opcoes.body))).toEqual({
      token: 'token-do-link',
      novaSenha: ' Senha nova forte 1 ',
    });
    expect(retirarSessaoRecemCriada()).toBeUndefined();
  });

  it('mostra o checklist de força e, com critério pendente, não envia e mostra o erro no campo, com o foco nele', async () => {
    const fetchSimulado = simularRespostasApi();
    render(<FormularioRedefinirSenha token="token-do-link" />);

    await salvar('curta');

    expect(fetchSimulado).not.toHaveBeenCalled();
    expect(screen.getByText('Um número')).toBeInTheDocument();
    expect(screen.getByLabelText('Nova senha')).toHaveAccessibleDescription(
      'A senha deve ter pelo menos 8 caracteres.',
    );
    expect(screen.getByLabelText('Nova senha')).toHaveFocus();
  });

  it('com TOKEN_REDEFINICAO_INVALIDO mostra a mensagem da API e o caminho para pedir outro link', async () => {
    simularRespostasApi([422, respostaErro('TOKEN_REDEFINICAO_INVALIDO', 'O link expirou ou já foi usado.')]);
    render(<FormularioRedefinirSenha token="token-vencido" />);

    await salvar('Senha nova forte 1');

    await screen.findByRole('region', { name: 'Este link não vale mais' });
    esperarLinkInvalido('O link expirou ou já foi usado.');
    expect(roteadorSimulado.replace).not.toHaveBeenCalled();
  });

  it('com LIMITE_REQUISICOES mostra a mensagem da API e deixa tentar de novo', async () => {
    simularRespostasApi([429, respostaErro('LIMITE_REQUISICOES', 'Muitas tentativas.')]);
    render(<FormularioRedefinirSenha token="token-do-link" />);

    await salvar('Senha nova forte 1');

    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas.');
    expect(screen.getByRole('button', { name: 'Salvar nova senha' })).toBeEnabled();
    expect(roteadorSimulado.replace).not.toHaveBeenCalled();
  });

  it('envia pelo teclado e trava o botão enquanto espera a resposta', async () => {
    let responder: (resposta: Response) => void = () => undefined;
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((r) => (responder = r))));
    render(<FormularioRedefinirSenha token="token-do-link" />);

    await userEvent.type(screen.getByLabelText('Nova senha'), 'Senha nova forte 1{Enter}');

    expect(await screen.findByRole('button', { name: 'Salvando…' })).toBeDisabled();
    responder(new Response(null, { status: 204 }));
    await vi.waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalledWith('/painel/entrar'));
  });

  it('sem token mostra o mesmo estado de link inválido, sem chamar a API', () => {
    const fetchSimulado = simularRespostasApi();
    render(<FormularioRedefinirSenha token={undefined} />);

    esperarLinkInvalido('Este link de redefinição está incompleto ou não é válido.');
    expect(fetchSimulado).not.toHaveBeenCalled();
  });
});
