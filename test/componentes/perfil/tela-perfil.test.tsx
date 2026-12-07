import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TelaPerfil } from '@/componentes/perfil/tela-perfil';
import { trocarSenhaLojista, trocarSenhaSuperAdmin } from '@/servicos/autenticacao.servico';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { chamadaFeita, configurarBaseApi, simularRespostasApi } from '../../apoio/api';
import { respostaErro, sessaoLojista, sessaoSuperAdmin } from '../../apoio/autenticacao';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);

const SENHA_ATUAL = 'Senha-antiga1';
const SENHA_NOVA = 'Senha-nova-forte1';

const areas = [
  { area: 'lojista', sessao: sessaoLojista, trocarSenha: trocarSenhaLojista, caminho: '/api/painel/senha' },
  { area: 'Super Admin', sessao: sessaoSuperAdmin, trocarSenha: trocarSenhaSuperAdmin, caminho: '/api/admin/senha' },
] as const;

async function abrir(area: (typeof areas)[number], ...respostas: Parameters<typeof simularRespostasApi>) {
  const fetchSimulado = simularRespostasApi([200, area.sessao], ...respostas);
  render(
    <ProvedorSessao>
      <TelaPerfil trocarSenha={area.trocarSenha} />
    </ProvedorSessao>,
  );
  await screen.findByRole('heading', { level: 1, name: 'Perfil' });
  return fetchSimulado;
}

async function preencher(atual: string, nova: string) {
  await userEvent.type(screen.getByLabelText('Senha atual'), atual);
  await userEvent.type(screen.getByLabelText('Nova senha'), nova);
}

const enviar = () => userEvent.click(screen.getByRole('button', { name: 'Trocar senha' }));

describe.each(areas)('TelaPerfil ($area)', (area) => {
  beforeEach(() => configurarBaseApi());

  it('mostra nome e e-mail só para leitura, com o aviso de que o e-mail não muda', async () => {
    await abrir(area);

    expect(screen.getByText(area.sessao.usuario.nome)).toBeVisible();
    expect(screen.getByText(area.sessao.usuario.email)).toBeVisible();
    expect(screen.getByText('O e-mail de acesso não pode ser alterado.')).toBeVisible();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('com 204 avisa, limpa o formulário e mantém a sessão', async () => {
    const fetchSimulado = await abrir(area, [204]);

    await preencher(SENHA_ATUAL, SENHA_NOVA);
    await enviar();

    expect(await screen.findByText('Senha alterada. Os outros aparelhos foram desconectados.')).toBeVisible();
    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado, 1);
    expect(new URL(url).pathname).toBe(area.caminho);
    expect(opcoes.method).toBe('PUT');
    expect(cabecalhos.get('Authorization')).toBe(`Bearer ${area.sessao.tokenAcesso}`);
    expect(JSON.parse(String(opcoes.body))).toEqual({ senhaAtual: SENHA_ATUAL, novaSenha: SENHA_NOVA });
    expect(screen.getByLabelText('Senha atual')).toHaveValue('');
    expect(screen.getByLabelText('Nova senha')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Trocar senha' })).toBeEnabled();
  });

  it('mostra o checklist de força na nova senha', async () => {
    await abrir(area);

    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0);
  });

  it('não envia nova senha fraca e mostra o erro no campo', async () => {
    const fetchSimulado = await abrir(area);

    await preencher(SENHA_ATUAL, 'fraca');
    await enviar();

    expect(await screen.findByText(/pelo menos 8 caracteres/)).toBeVisible();
    expect(fetchSimulado).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Nova senha')).toHaveFocus();
  });

  it('exige a senha atual antes de enviar', async () => {
    const fetchSimulado = await abrir(area);

    await userEvent.type(screen.getByLabelText('Nova senha'), SENHA_NOVA);
    await enviar();

    expect(await screen.findByText('Informe a senha atual.')).toBeVisible();
    expect(fetchSimulado).toHaveBeenCalledTimes(1);
  });

  it('SENHA_ATUAL_INCORRETA vira erro no campo da senha atual, com foco, e não limpa o formulário', async () => {
    await abrir(area, [422, respostaErro('SENHA_ATUAL_INCORRETA', 'A senha atual está incorreta.')]);

    await preencher(SENHA_ATUAL, SENHA_NOVA);
    await enviar();

    expect(await screen.findByText('A senha atual está incorreta.')).toBeVisible();
    expect(screen.getByLabelText('Senha atual')).toHaveAccessibleDescription('A senha atual está incorreta.');
    expect(screen.getByLabelText('Senha atual')).toHaveFocus();
    expect(screen.getByLabelText('Nova senha')).toHaveValue(SENHA_NOVA);
  });

  it('VALIDACAO do servidor vai para o campo indicado', async () => {
    await abrir(area, [
      422,
      { codigo: 'VALIDACAO', mensagem: 'Dados inválidos.', detalhes: [{ campo: 'novaSenha', mensagem: 'Senha muito comum.' }] },
    ]);

    await preencher(SENHA_ATUAL, SENHA_NOVA);
    await enviar();

    expect(await screen.findByText('Senha muito comum.')).toBeVisible();
    expect(screen.getByLabelText('Nova senha')).toHaveFocus();
  });

  it('LIMITE_REQUISICOES mostra a mensagem de sempre no topo do formulário', async () => {
    await abrir(area, [429, respostaErro('LIMITE_REQUISICOES', 'Muitas tentativas. Aguarde um pouco.')]);

    await preencher(SENHA_ATUAL, SENHA_NOVA);
    await enviar();

    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas. Aguarde um pouco.');
  });

  it('NAO_AUTENTICADO renova a sessão e repete a troca', async () => {
    const fetchSimulado = await abrir(
      area,
      [401, respostaErro('NAO_AUTENTICADO')],
      [200, { ...area.sessao, tokenAcesso: 'token-novo' }],
      [204],
    );

    await preencher(SENHA_ATUAL, SENHA_NOVA);
    await enviar();

    expect(await screen.findByText(/Senha alterada/)).toBeVisible();
    expect(chamadaFeita(fetchSimulado, 3).cabecalhos.get('Authorization')).toBe('Bearer token-novo');
  });
});
