import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import {
  alterarAtivoCupom,
  criarCupom,
  editarCupom,
  excluirCupom,
  listarCupons,
} from '@/servicos/cupons.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { cupomBemvindo, cupomFrete } from '../apoio/cupons';

const entrada = {
  codigo: 'BEMVINDO',
  desconto: { tipo: 'valor_fixo', valor: 500 },
  validoAte: '2026-11-30',
  subtotalMinimo: 3000,
  limiteUsos: 10,
  umUsoPorCliente: true,
} as const;

const servicos = [
  {
    nome: 'listarCupons',
    chamar: () => listarCupons('token-acesso'),
    resposta: { cupons: [cupomBemvindo, cupomFrete] },
    foraDoContrato: { cupons: [{ ...cupomBemvindo, usosRealizados: -1 }] },
    status: 200,
    metodo: 'GET',
    caminho: '/api/painel/cupons',
    corpo: undefined,
  },
  {
    nome: 'criarCupom',
    chamar: () => criarCupom('token-acesso', entrada),
    resposta: cupomBemvindo,
    foraDoContrato: { ...cupomBemvindo, ativo: 'sim' },
    status: 201,
    metodo: 'POST',
    caminho: '/api/painel/cupons',
    corpo: entrada,
  },
  {
    nome: 'editarCupom',
    chamar: () => editarCupom('token-acesso', cupomBemvindo.id, entrada),
    resposta: cupomBemvindo,
    foraDoContrato: { ...cupomBemvindo, id: '' },
    status: 200,
    metodo: 'PUT',
    caminho: `/api/painel/cupons/${cupomBemvindo.id}`,
    corpo: entrada,
  },
  {
    nome: 'alterarAtivoCupom',
    chamar: () => alterarAtivoCupom('token-acesso', cupomBemvindo.id, { ativo: false }),
    resposta: { ...cupomBemvindo, ativo: false },
    foraDoContrato: { ...cupomBemvindo, validoAte: '30/11/2026' },
    status: 200,
    metodo: 'PATCH',
    caminho: `/api/painel/cupons/${cupomBemvindo.id}/ativo`,
    corpo: { ativo: false },
  },
] as const;

describe('serviços de cupons', () => {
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

  it.each(servicos)('$nome converte a resposta de erro em ErroApi', async (s) => {
    simularRespostasApi([404, respostaErro('CUPOM_NAO_ENCONTRADO', 'Cupom não encontrado.')]);

    const erro = await s.chamar().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'CUPOM_NAO_ENCONTRADO', mensagem: 'Cupom não encontrado.' });
  });

  it('excluirCupom chama DELETE no cupom com o token e resolve com 204', async () => {
    const fetchSimulado = simularRespostasApi([204]);

    await expect(excluirCupom('token-acesso', cupomFrete.id)).resolves.toBeUndefined();

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/painel/cupons/${cupomFrete.id}`);
    expect(opcoes.method).toBe('DELETE');
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
  });

  it('excluirCupom converte a resposta de erro em ErroApi', async () => {
    simularRespostasApi([404, respostaErro('CUPOM_NAO_ENCONTRADO', 'Mensagem da API.')]);

    await expect(excluirCupom('token-acesso', cupomFrete.id)).rejects.toMatchObject({
      codigo: 'CUPOM_NAO_ENCONTRADO',
    });
  });
});
