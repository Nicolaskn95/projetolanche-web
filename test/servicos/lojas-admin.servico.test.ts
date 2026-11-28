import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import { listarLojasAdmin } from '@/servicos/lojas-admin.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { CURSOR_LOJAS, listaLojasAdmin, lojaDoZe } from '../apoio/lojas-admin';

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
