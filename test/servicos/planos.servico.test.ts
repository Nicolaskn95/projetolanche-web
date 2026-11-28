import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import { alterarAtivoPlano, criarPlano, editarPlano, listarPlanos } from '@/servicos/planos.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { planoBasico, planoCompleto } from '../apoio/planos';

const entrada = { nome: 'Básico', valorMensal: 4990 } as const;

const servicos = [
  {
    nome: 'listarPlanos',
    chamar: () => listarPlanos('token-acesso'),
    resposta: { planos: [planoBasico, planoCompleto] },
    foraDoContrato: { planos: [{ ...planoBasico, valorMensal: -1 }] },
    status: 200,
    metodo: 'GET',
    caminho: '/api/admin/planos',
    corpo: undefined,
  },
  {
    nome: 'criarPlano',
    chamar: () => criarPlano('token-acesso', entrada),
    resposta: planoBasico,
    foraDoContrato: { ...planoBasico, ativo: 'sim' },
    status: 201,
    metodo: 'POST',
    caminho: '/api/admin/planos',
    corpo: entrada,
  },
  {
    nome: 'editarPlano',
    chamar: () => editarPlano('token-acesso', planoBasico.id, entrada),
    resposta: planoBasico,
    foraDoContrato: { ...planoBasico, id: '' },
    status: 200,
    metodo: 'PUT',
    caminho: `/api/admin/planos/${planoBasico.id}`,
    corpo: entrada,
  },
  {
    nome: 'alterarAtivoPlano',
    chamar: () => alterarAtivoPlano('token-acesso', planoBasico.id, { ativo: false }),
    resposta: { ...planoBasico, ativo: false },
    foraDoContrato: { ...planoBasico, criadoEm: 'ontem' },
    status: 200,
    metodo: 'PATCH',
    caminho: `/api/admin/planos/${planoBasico.id}/ativo`,
    corpo: { ativo: false },
  },
] as const;

describe('serviços de planos', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it.each(servicos)('$nome chama $metodo $caminho com o token e o corpo, sem identificador de loja', async (s) => {
    const fetchSimulado = simularRespostasApi([s.status, s.resposta]);

    await s.chamar();

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}${s.caminho}`);
    expect(opcoes.method).toBe(s.metodo);
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
    expect(opcoes.body === undefined ? undefined : JSON.parse(String(opcoes.body))).toEqual(s.corpo);
    expect(`${url} ${String(opcoes.body)}`).not.toContain('tenantId');
  });

  it.each(servicos)('$nome devolve a resposta validada pelo esquema', async (s) => {
    simularRespostasApi([s.status, s.resposta]);

    await expect(s.chamar()).resolves.toEqual(s.resposta);
  });

  it.each(servicos)('$nome recusa uma resposta fora do contrato', async (s) => {
    simularRespostasApi([s.status, s.foraDoContrato]);

    await expect(s.chamar()).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it.each(servicos)('$nome converte a resposta de erro em ErroApi pelo codigo', async (s) => {
    simularRespostasApi([404, respostaErro('PLANO_NAO_ENCONTRADO', 'Plano não encontrado.')]);

    const erro = await s.chamar().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'PLANO_NAO_ENCONTRADO', mensagem: 'Plano não encontrado.' });
  });
});
