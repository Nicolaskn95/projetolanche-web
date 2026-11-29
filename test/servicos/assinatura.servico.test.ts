import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import { iniciarAssinatura, listarPlanosAssinatura, obterAssinatura } from '@/servicos/assinatura.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { assinaturaAutorizada, planosDisponiveis, respostaInicioAssinatura } from '../apoio/assinatura';
import { respostaErro } from '../apoio/autenticacao';

const servicos = [
  {
    nome: 'obterAssinatura',
    chamar: () => obterAssinatura('token-acesso'),
    resposta: assinaturaAutorizada,
    foraDoContrato: { ...assinaturaAutorizada, situacao: 'desconhecida' },
    caminho: '/api/painel/assinatura',
  },
  {
    nome: 'listarPlanosAssinatura',
    chamar: () => listarPlanosAssinatura('token-acesso'),
    resposta: planosDisponiveis,
    foraDoContrato: { planos: [{ ...planosDisponiveis.planos[0], valorMensal: -1 }] },
    caminho: '/api/painel/assinatura/planos',
  },
  {
    nome: 'iniciarAssinatura',
    chamar: () => iniciarAssinatura('token-acesso', 'b1b2c3d4e5f6a7b8c9d0e1f2'),
    resposta: respostaInicioAssinatura,
    foraDoContrato: { urlPagamento: 'nao-e-url' },
    caminho: '/api/painel/assinatura',
    metodo: 'POST',
    corpo: { planoId: 'b1b2c3d4e5f6a7b8c9d0e1f2' },
  },
] as const;

describe('serviços de assinatura', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it.each(servicos)('$nome chama o caminho com o token, sem identificador de loja', async (s) => {
    const fetchSimulado = simularRespostasApi([200, s.resposta]);

    await s.chamar();

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}${s.caminho}`);
    expect(opcoes.method).toBe('metodo' in s ? s.metodo : 'GET');
    expect(opcoes.body === undefined ? undefined : JSON.parse(String(opcoes.body))).toEqual('corpo' in s ? s.corpo : undefined);
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
    expect(url).not.toContain('tenantId');
  });

  it.each(servicos)('$nome devolve a resposta validada pelo esquema', async (s) => {
    simularRespostasApi([200, s.resposta]);

    await expect(s.chamar()).resolves.toEqual(s.resposta);
  });

  it.each(servicos)('$nome recusa uma resposta fora do contrato', async (s) => {
    simularRespostasApi([200, s.foraDoContrato]);

    await expect(s.chamar()).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it.each(servicos)('$nome converte a resposta de erro em ErroApi pelo codigo', async (s) => {
    simularRespostasApi([401, respostaErro('NAO_AUTENTICADO', 'Entre de novo.')]);

    const erro = await s.chamar().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'NAO_AUTENTICADO' });
  });
});
