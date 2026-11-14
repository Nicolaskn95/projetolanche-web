import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FormularioEntrar } from '@/componentes/painel/formulario-entrar';
import { retirarSessaoRecemCriada } from '@/sessao/sessao-recem-criada';

import { chamadaFeita, configurarBaseApi, simularRespostasApi } from '../../apoio/api';
import { respostaErro, sessaoLojista, sessaoSuperAdmin } from '../../apoio/autenticacao';
import { roteadorSimulado } from '../../apoio/navegacao';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);

async function preencherEEntrar(email = 'ze@lanche.com', senha = 'senha-bem-forte') {
  await userEvent.type(screen.getByLabelText('E-mail'), email);
  await userEvent.type(screen.getByLabelText('Senha'), senha);
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
}

describe('FormularioEntrar', () => {
  beforeEach(() => {
    configurarBaseApi();
    roteadorSimulado.replace.mockReset();
    retirarSessaoRecemCriada();
  });

  it('com lojista leva ao painel e entrega a sessão ao provedor', async () => {
    const fetchSimulado = simularRespostasApi([200, sessaoLojista]);
    render(<FormularioEntrar />);

    await preencherEEntrar('  ze@lanche.com ');

    await vi.waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalledWith('/painel'));
    expect(JSON.parse(String(chamadaFeita(fetchSimulado).opcoes.body))).toEqual({
      email: 'ze@lanche.com',
      senha: 'senha-bem-forte',
    });
    expect(retirarSessaoRecemCriada()).toEqual(sessaoLojista);
  });

  it('com Super Admin leva à administração', async () => {
    simularRespostasApi([200, sessaoSuperAdmin]);
    render(<FormularioEntrar />);

    await preencherEEntrar('admin@plataforma.com');

    await vi.waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalledWith('/admin'));
    expect(retirarSessaoRecemCriada()).toBeUndefined();
  });

  it.each(['CREDENCIAIS_INVALIDAS', 'LIMITE_REQUISICOES'] as const)(
    'com %s mostra a mensagem da API e deixa tentar de novo',
    async (codigo) => {
      simularRespostasApi([codigo === 'LIMITE_REQUISICOES' ? 429 : 401, respostaErro(codigo, 'Mensagem da API.')]);
      render(<FormularioEntrar />);

      await preencherEEntrar();

      expect(await screen.findByRole('alert')).toHaveTextContent('Mensagem da API.');
      expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
      expect(roteadorSimulado.replace).not.toHaveBeenCalled();
    },
  );

  it('sem preencher não envia, mostra o que falta e põe o foco no primeiro campo', async () => {
    const fetchSimulado = simularRespostasApi();
    render(<FormularioEntrar />);

    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(fetchSimulado).not.toHaveBeenCalled();
    expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('E-mail inválido.');
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Senha')).toHaveAccessibleDescription('Informe a senha.');
    expect(screen.getByLabelText('E-mail')).toHaveFocus();
  });

  it('envia pelo teclado e trava o botão enquanto espera a resposta', async () => {
    let responder: (resposta: Response) => void = () => undefined;
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((r) => (responder = r))));
    render(<FormularioEntrar />);

    await userEvent.type(screen.getByLabelText('E-mail'), 'ze@lanche.com');
    await userEvent.type(screen.getByLabelText('Senha'), 'senha-bem-forte{Enter}');

    expect(await screen.findByRole('button', { name: 'Entrando…' })).toBeDisabled();
    responder(new Response(JSON.stringify(sessaoLojista), { status: 200 }));
    await vi.waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalledWith('/painel'));
  });

  it('oferece o caminho para criar a conta', () => {
    render(<FormularioEntrar />);

    expect(screen.getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/painel/cadastro');
  });

  it('oferece o caminho para recuperar a senha', () => {
    render(<FormularioEntrar />);

    expect(screen.getByRole('link', { name: 'Esqueci minha senha' })).toHaveAttribute(
      'href',
      '/painel/recuperar-senha',
    );
  });
});
