import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import { listarClientes, listarPedidosCliente } from '@/servicos/clientes.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { clienteMaria, historicoMaria, listaClientes } from '../apoio/clientes';

const servicos = [
  {
    nome: 'listarClientes',
    chamar: (cursor?: string) => listarClientes('token-acesso', cursor),
    resposta: listaClientes,
    foraDoContrato: { clientes: [{ ...clienteMaria, whatsapp: 'abc' }], proximoCursor: null },
    caminho: '/api/painel/clientes',
  },
  {
    nome: 'listarPedidosCliente',
    chamar: (cursor?: string) => listarPedidosCliente('token-acesso', clienteMaria.id, cursor),
    resposta: historicoMaria,
    foraDoContrato: { ...historicoMaria, pedidos: [{ ...historicoMaria.pedidos[0], status: 'inventado' }] },
    caminho: `/api/painel/clientes/${clienteMaria.id}/pedidos`,
  },
] as const;

describe('serviços de clientes (RF13)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it.each(servicos)('$nome sem cursor chama GET sem query string, com o token e sem tenantId', async (s) => {
    const fetchSimulado = simularRespostasApi([200, s.resposta]);

    await s.chamar();

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}${s.caminho}`);
    expect(opcoes.method).toBe('GET');
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
    expect(url).not.toContain('tenantId');
  });

  it.each(servicos)('$nome com cursor envia só ?cursor=', async (s) => {
    const fetchSimulado = simularRespostasApi([200, s.resposta]);

    await s.chamar('abc_-1');

    expect(chamadaFeita(fetchSimulado).url).toBe(`${URL_API_TESTE}${s.caminho}?cursor=abc_-1`);
  });

  it.each(servicos)('$nome devolve a resposta validada pelo esquema', async (s) => {
    simularRespostasApi([200, s.resposta]);

    await expect(s.chamar()).resolves.toEqual(s.resposta);
  });

  it.each(servicos)('$nome recusa uma resposta fora do contrato', async (s) => {
    simularRespostasApi([200, s.foraDoContrato]);

    await expect(s.chamar()).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it.each(servicos)('$nome converte a resposta de erro em ErroApi', async (s) => {
    simularRespostasApi([404, respostaErro('CLIENTE_NAO_ENCONTRADO', 'Mensagem da API.')]);

    const erro = await s.chamar().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'CLIENTE_NAO_ENCONTRADO', mensagem: 'Mensagem da API.' });
  });
});
