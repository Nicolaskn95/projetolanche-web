import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import {
  atualizarZonaEntrega,
  definirModoEntrega,
  obterConfiguracaoEntrega,
  salvarFaixasDistancia,
  criarZonaEntrega,
  excluirZonaEntrega,
  listarZonasEntrega,
  localizarEnderecoLoja,
} from '@/servicos/entregas.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { entradaDadosLoja } from '../apoio/lojas';
import { configuracaoRaioTresFaixas, zonaCentro, zonaMooca } from '../apoio/entregas';

const entrada = { cidade: 'São Paulo', bairro: 'Centro', taxa: 500 };

const enderecoLoja = entradaDadosLoja.endereco;
const pracaDaSe = { latitude: -23.5503, longitude: -46.6339 };

const servicos = [
  {
    nome: 'localizarEnderecoLoja',
    chamar: () => localizarEnderecoLoja('token-acesso', enderecoLoja),
    resposta: { situacao: 'encontrado', coordenadas: pracaDaSe },
    foraDoContrato: { situacao: 'encontrado', coordenadas: { latitude: 95, longitude: 0 } },
    status: 200,
    metodo: 'POST',
    caminho: '/api/painel/entrega/localizacao',
    corpoEnviado: { endereco: enderecoLoja },
  },
  {
    nome: 'listarZonasEntrega',
    chamar: () => listarZonasEntrega('token-acesso'),
    resposta: { zonas: [zonaCentro, zonaMooca] },
    foraDoContrato: { zonas: [{ ...zonaCentro, taxa: 4.5 }] },
    status: 200,
    metodo: 'GET',
    caminho: '/api/painel/zonas-entrega',
    corpoEnviado: undefined,
  },
  {
    nome: 'criarZonaEntrega',
    chamar: () => criarZonaEntrega('token-acesso', entrada),
    resposta: zonaCentro,
    foraDoContrato: { ...zonaCentro, taxa: -1 },
    status: 201,
    metodo: 'POST',
    caminho: '/api/painel/zonas-entrega',
    corpoEnviado: entrada,
  },
  {
    nome: 'atualizarZonaEntrega',
    chamar: () => atualizarZonaEntrega('token-acesso', zonaCentro.id, entrada),
    resposta: zonaCentro,
    foraDoContrato: { ...zonaCentro, bairro: undefined },
    status: 200,
    metodo: 'PUT',
    caminho: `/api/painel/zonas-entrega/${zonaCentro.id}`,
    corpoEnviado: entrada,
  },
  {
    nome: 'obterConfiguracaoEntrega',
    chamar: () => obterConfiguracaoEntrega('token-acesso'),
    resposta: configuracaoRaioTresFaixas,
    foraDoContrato: { ...configuracaoRaioTresFaixas, modoEntrega: 'distancia' },
    status: 200,
    metodo: 'GET',
    caminho: '/api/painel/entrega/configuracao',
    corpoEnviado: undefined,
  },
  {
    nome: 'salvarFaixasDistancia',
    chamar: () => salvarFaixasDistancia('token-acesso', configuracaoRaioTresFaixas.faixas),
    resposta: configuracaoRaioTresFaixas,
    foraDoContrato: { ...configuracaoRaioTresFaixas, raioMetros: 'oito' },
    status: 200,
    metodo: 'PUT',
    caminho: '/api/painel/entrega/faixas',
    corpoEnviado: { faixas: configuracaoRaioTresFaixas.faixas },
  },
  {
    nome: 'definirModoEntrega',
    chamar: () => definirModoEntrega('token-acesso', 'raio'),
    resposta: configuracaoRaioTresFaixas,
    foraDoContrato: { ...configuracaoRaioTresFaixas, faixas: 'nenhuma' },
    status: 200,
    metodo: 'PUT',
    caminho: '/api/painel/entrega/modo',
    corpoEnviado: { modoEntrega: 'raio' },
  },
] as const;

describe('serviços das zonas de entrega', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it.each(servicos)(
    '$nome chama $metodo $caminho com o token da sessão, o corpo e sem identificador de loja',
    async ({ chamar, resposta, status, metodo, caminho, corpoEnviado }) => {
      const fetchSimulado = simularRespostasApi([status, resposta]);

      await chamar();

      const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
      expect(url).toBe(`${URL_API_TESTE}${caminho}`);
      expect(opcoes.method).toBe(metodo);
      expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
      expect(opcoes.body).toBe(corpoEnviado === undefined ? undefined : JSON.stringify(corpoEnviado));
      expect(`${url} ${String(opcoes.body)}`).not.toContain('tenantId');
    },
  );

  it.each(servicos)('$nome devolve a resposta validada pelo esquema', async ({ chamar, resposta, status }) => {
    simularRespostasApi([status, resposta]);

    await expect(chamar()).resolves.toEqual(resposta);
  });

  it.each(servicos)('$nome recusa uma resposta fora do contrato', async ({ chamar, foraDoContrato, status }) => {
    simularRespostasApi([status, foraDoContrato]);

    await expect(chamar()).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it.each(servicos)('$nome converte a resposta de erro em ErroApi', async ({ chamar }) => {
    simularRespostasApi([409, respostaErro('ZONA_ENTREGA_DUPLICADA', 'Mensagem da API.')]);

    const erro = await chamar().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'ZONA_ENTREGA_DUPLICADA', mensagem: 'Mensagem da API.' });
  });

  it('excluirZonaEntrega chama DELETE na zona com o token e resolve com 204', async () => {
    const fetchSimulado = simularRespostasApi([204]);

    await expect(excluirZonaEntrega('token-acesso', zonaMooca.id)).resolves.toBeUndefined();

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/painel/zonas-entrega/${zonaMooca.id}`);
    expect(opcoes.method).toBe('DELETE');
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
  });

  it('excluirZonaEntrega converte a resposta de erro em ErroApi', async () => {
    simularRespostasApi([404, respostaErro('ZONA_ENTREGA_NAO_ENCONTRADA', 'Mensagem da API.')]);

    await expect(excluirZonaEntrega('token-acesso', zonaMooca.id)).rejects.toMatchObject({
      codigo: 'ZONA_ENTREGA_NAO_ENCONTRADA',
    });
  });
});
