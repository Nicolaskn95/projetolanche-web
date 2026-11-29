import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import { alterarBloqueioLoja, criarContaLojista, listarLojasAdmin } from '@/servicos/lojas-admin.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { CURSOR_LOJAS, listaLojasAdmin, lojaDoZe, lojaEmTeste } from '../apoio/lojas-admin';

describe('listarLojasAdmin', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('chama GET /api/admin/lojas com o token, sem cursor nem identificador de loja', async () => {
    const fetchSimulado = simularRespostasApi([200, listaLojasAdmin]);

    await expect(listarLojasAdmin('token-acesso')).resolves.toEqual(listaLojasAdmin);

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/admin/lojas`);
    expect(opcoes.method).toBe('GET');
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
    expect(url).not.toContain('tenantId');
  });

  it('com cursor, pede a página seguinte pela query string', async () => {
    const fetchSimulado = simularRespostasApi([200, listaLojasAdmin]);

    await listarLojasAdmin('token-acesso', CURSOR_LOJAS);

    expect(chamadaFeita(fetchSimulado).url).toBe(`${URL_API_TESTE}/api/admin/lojas?cursor=${CURSOR_LOJAS}`);
  });

  it('recusa uma resposta fora do contrato', async () => {
    simularRespostasApi([200, { lojas: [{ ...lojaDoZe, situacao: 'suspensa' }], proximoCursor: null }]);

    await expect(listarLojasAdmin('token-acesso')).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it('converte a resposta de erro em ErroApi pelo codigo', async () => {
    simularRespostasApi([403, respostaErro('ACESSO_NEGADO', 'Acesso negado.')]);

    const erro = await listarLojasAdmin('token-acesso').catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'ACESSO_NEGADO' });
  });
});

describe('alterarBloqueioLoja', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('chama PATCH /api/admin/lojas/:lojaId/bloqueio com o token e { bloqueada }, e devolve a loja', async () => {
    const bloqueada = {
      ...lojaDoZe,
      situacao: 'bloqueada',
      bloqueadaPeloSuperAdmin: true,
    };
    const fetchSimulado = simularRespostasApi([200, bloqueada]);

    await expect(alterarBloqueioLoja('token-acesso', lojaDoZe.id, { bloqueada: true })).resolves.toEqual(bloqueada);

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/admin/lojas/${lojaDoZe.id}/bloqueio`);
    expect(opcoes.method).toBe('PATCH');
    expect(opcoes.body).toBe(JSON.stringify({ bloqueada: true }));
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
  });

  it('recusa uma resposta fora do contrato', async () => {
    simularRespostasApi([200, { ...lojaDoZe, bloqueadaPeloSuperAdmin: 'sim' }]);

    await expect(alterarBloqueioLoja('token-acesso', lojaDoZe.id, { bloqueada: true })).rejects.toBeInstanceOf(
      ErroRespostaForaDoContrato,
    );
  });

  it('converte LOJA_NAO_ENCONTRADA em ErroApi pelo codigo', async () => {
    simularRespostasApi([404, respostaErro('LOJA_NAO_ENCONTRADA', 'Loja não encontrada.')]);

    const erro = await alterarBloqueioLoja('token-acesso', lojaDoZe.id, {
      bloqueada: false,
    }).catch((e: unknown) => e);

    expect(erro).toMatchObject({ codigo: 'LOJA_NAO_ENCONTRADA' });
  });
});

describe('criarContaLojista', () => {
  const entrada = {
    nome: 'Maria Souza',
    email: 'maria@example.com',
    nomeLoja: 'Pastelaria da Maria',
    slug: 'pastelaria-da-maria',
  };

  beforeEach(() => {
    configurarBaseApi();
  });

  it('chama POST /api/admin/lojas com o token e a entrada, sem senha, e devolve a loja criada', async () => {
    const fetchSimulado = simularRespostasApi([201, lojaEmTeste]);

    await expect(criarContaLojista('token-acesso', entrada)).resolves.toEqual(lojaEmTeste);

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/admin/lojas`);
    expect(opcoes.method).toBe('POST');
    expect(opcoes.body).toBe(JSON.stringify(entrada));
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
  });

  it('recusa uma resposta fora do contrato', async () => {
    simularRespostasApi([201, { ...lojaEmTeste, situacao: 'suspensa' }]);

    await expect(criarContaLojista('token-acesso', entrada)).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it('converte EMAIL_JA_CADASTRADO em ErroApi pelo codigo', async () => {
    simularRespostasApi([409, respostaErro('EMAIL_JA_CADASTRADO', 'E-mail já cadastrado.')]);

    const erro = await criarContaLojista('token-acesso', entrada).catch((e: unknown) => e);

    expect(erro).toMatchObject({ codigo: 'EMAIL_JA_CADASTRADO' });
  });
});
