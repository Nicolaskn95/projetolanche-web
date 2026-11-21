import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import { consultarCep, listarBairrosAtendidos } from '@/servicos/entrega-publica.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { consultaCentroAtendido, consultaEscolherBairro, zonaCentro, zonaMooca } from '../apoio/entregas';

const servicos = [
  {
    nome: 'listarBairrosAtendidos',
    chamar: () => listarBairrosAtendidos('lanche-do-ze'),
    resposta: { bairros: [zonaCentro, zonaMooca] },
    foraDoContrato: { bairros: [{ ...zonaCentro, taxa: 4.5 }] },
    caminho: '/api/publico/lojas/lanche-do-ze/entrega/bairros',
  },
  {
    nome: 'consultarCep',
    chamar: () => consultarCep('lanche-do-ze', '01001000'),
    resposta: consultaCentroAtendido,
    foraDoContrato: { situacao: 'atendido', endereco: consultaCentroAtendido.endereco },
    caminho: '/api/publico/lojas/lanche-do-ze/entrega/cep/01001000',
  },
] as const;

describe('serviços da entrega pública', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it.each(servicos)('$nome chama GET $caminho só com o slug, sem token e sem identificador de loja', async ({ chamar, resposta, caminho }) => {
    const fetchSimulado = simularRespostasApi([200, resposta]);

    await chamar();

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}${caminho}`);
    expect(opcoes.method).toBe('GET');
    expect(opcoes.body).toBeUndefined();
    expect(cabecalhos.has('Authorization')).toBe(false);
    expect(url).not.toContain('tenantId');
  });

  it.each(servicos)('$nome devolve a resposta validada pelo contrato', async ({ chamar, resposta }) => {
    simularRespostasApi([200, resposta]);

    await expect(chamar()).resolves.toEqual(resposta);
  });

  it.each(servicos)('$nome recusa uma resposta fora do contrato', async ({ chamar, foraDoContrato }) => {
    simularRespostasApi([200, foraDoContrato]);

    await expect(chamar()).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it.each(servicos)('$nome converte a resposta de erro em ErroApi', async ({ chamar }) => {
    simularRespostasApi([404, respostaErro('LOJA_NAO_ENCONTRADA', 'Mensagem da API.')]);

    const erro = await chamar().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'LOJA_NAO_ENCONTRADA', mensagem: 'Mensagem da API.' });
  });

  it('consultarCep aceita a resposta escolher_bairro, que não traz endereço', async () => {
    simularRespostasApi([200, consultaEscolherBairro]);

    await expect(consultarCep('lanche-do-ze', '01001000')).resolves.toEqual({ situacao: 'escolher_bairro' });
  });
});
