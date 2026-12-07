import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import { trocarSenhaLojista, trocarSenhaSuperAdmin } from '@/servicos/autenticacao.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';

const entrada = { senhaAtual: 'Senha-antiga1', novaSenha: 'Senha-nova-forte1' };

const servicos = [
  { nome: 'trocarSenhaLojista', chamar: () => trocarSenhaLojista('token-acesso', entrada), caminho: '/api/painel/senha' },
  { nome: 'trocarSenhaSuperAdmin', chamar: () => trocarSenhaSuperAdmin('token-acesso', entrada), caminho: '/api/admin/senha' },
] as const;

describe('serviços de troca de senha (RF39, RF14)', () => {
  beforeEach(() => configurarBaseApi());

  it.each(servicos)('$nome chama PUT $caminho com o token e o corpo da entrada', async ({ chamar, caminho }) => {
    const fetchSimulado = simularRespostasApi([204]);

    await expect(chamar()).resolves.toBeUndefined();

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}${caminho}`);
    expect(opcoes.method).toBe('PUT');
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
    expect(opcoes.body).toBe(JSON.stringify(entrada));
  });

  it.each(servicos)('$nome recusa um status de sucesso diferente de 204', async ({ chamar }) => {
    simularRespostasApi([200, {}]);

    await expect(chamar()).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it.each(servicos)('$nome converte SENHA_ATUAL_INCORRETA em ErroApi', async ({ chamar }) => {
    simularRespostasApi([422, respostaErro('SENHA_ATUAL_INCORRETA', 'A senha atual está incorreta.')]);

    const erro = await chamar().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'SENHA_ATUAL_INCORRETA', mensagem: 'A senha atual está incorreta.' });
  });
});
