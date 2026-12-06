import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FormularioCadastro } from '@/componentes/painel/formulario-cadastro';
import { retirarSessaoRecemCriada } from '@/sessao/sessao-recem-criada';

import { chamadaFeita, configurarBaseApi, simularRespostasApi } from '../../apoio/api';
import { entradaCadastro, respostaErro, sessaoLojista } from '../../apoio/autenticacao';
import { roteadorSimulado } from '../../apoio/navegacao';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);

async function preencherECadastrar(dados = entradaCadastro) {
  await userEvent.type(screen.getByLabelText('Seu nome'), dados.nome);
  await userEvent.type(screen.getByLabelText('E-mail'), dados.email);
  await userEvent.type(screen.getByLabelText('Senha'), dados.senha);
  await userEvent.type(screen.getByLabelText('Nome da loja'), dados.nomeLoja);
  await userEvent.type(screen.getByLabelText('Endereço do cardápio'), dados.slug);
  await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
}

describe('FormularioCadastro', () => {
  beforeEach(() => {
    configurarBaseApi();
    roteadorSimulado.replace.mockReset();
    retirarSessaoRecemCriada();
  });

  it('com dados válidos cria a conta e leva ao painel já com a sessão', async () => {
    const fetchSimulado = simularRespostasApi([201, sessaoLojista]);
    render(<FormularioCadastro />);

    await preencherECadastrar();

    await vi.waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalledWith('/painel'));
    expect(JSON.parse(String(chamadaFeita(fetchSimulado).opcoes.body))).toEqual(entradaCadastro);
    expect(retirarSessaoRecemCriada()).toEqual(sessaoLojista);
  });

  it('mostra o checklist de força e não envia com critério pendente', async () => {
    const fetchSimulado = simularRespostasApi();
    render(<FormularioCadastro />);

    await preencherECadastrar({ ...entradaCadastro, senha: 'semnumero' });

    expect(screen.getByText('Um número').closest('li')).toHaveTextContent('Pendente');
    expect(screen.getByText('Uma letra minúscula').closest('li')).toHaveTextContent('Atendido');
    expect(fetchSimulado).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Senha')).toHaveFocus();
  });

  it.each([
    ['reservado', 'painel', 'Este endereço é reservado pelo sistema. Escolha outro.'],
    [
      'fora do formato',
      'Lanche-',
      'Use apenas letras minúsculas, números e hífen, começando e terminando com letra ou número.',
    ],
  ])('recusa o endereço %s antes de enviar', async (_caso, slug, mensagem) => {
    const fetchSimulado = simularRespostasApi();
    render(<FormularioCadastro />);

    await preencherECadastrar({ ...entradaCadastro, slug });

    expect(fetchSimulado).not.toHaveBeenCalled();
    const campo = screen.getByLabelText('Endereço do cardápio');
    expect(campo).toHaveAccessibleDescription(expect.stringContaining(mensagem));
    expect(campo).toHaveFocus();
  });

  it.each([
    ['SLUG_INDISPONIVEL', 'Endereço do cardápio', 'Este endereço já está em uso.'],
    ['EMAIL_JA_CADASTRADO', 'E-mail', 'Este e-mail já tem conta.'],
  ] as const)('mostra %s no campo %s', async (codigo, rotulo, mensagem) => {
    simularRespostasApi([409, respostaErro(codigo, mensagem)]);
    render(<FormularioCadastro />);

    await preencherECadastrar();

    const campo = screen.getByLabelText(rotulo);
    await vi.waitFor(() =>
      expect(campo).toHaveAccessibleDescription(expect.stringContaining(mensagem)),
    );
    expect(campo).toHaveFocus();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(roteadorSimulado.replace).not.toHaveBeenCalled();
  });

  it('com LIMITE_REQUISICOES mostra a mensagem no topo', async () => {
    simularRespostasApi([429, respostaErro('LIMITE_REQUISICOES', 'Muitas tentativas.')]);
    render(<FormularioCadastro />);

    await preencherECadastrar();

    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas.');
  });

  it('mostra como vai ficar o link do cardápio enquanto o endereço é digitado', async () => {
    render(<FormularioCadastro />);
    const previa = screen.getByTestId('previa-link');
    expect(previa).toHaveTextContent('/sua-loja');

    await userEvent.type(screen.getByLabelText('Endereço do cardápio'), 'lanche-do-ze');

    expect(previa).toHaveTextContent(`${window.location.host}/lanche-do-ze`);
  });

  it('o endereço não recebe correção nem letra maiúscula automática do teclado', () => {
    render(<FormularioCadastro />);

    const campo = screen.getByLabelText('Endereço do cardápio');
    expect(campo).toHaveAttribute('spellcheck', 'false');
    expect(campo).toHaveAttribute('autocapitalize', 'none');
  });

  it('oferece o caminho para quem já tem conta', () => {
    render(<FormularioCadastro />);

    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/painel/entrar');
  });
});
