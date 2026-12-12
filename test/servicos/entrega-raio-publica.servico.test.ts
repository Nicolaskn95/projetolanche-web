import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import {
  calcularEntregaRaio,
  consultarCepRaio,
  localizarEnderecoEntrega,
  obterEnderecoPorLocalizacao,
} from '@/servicos/entrega-raio-publica.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { enderecoDaSe, pontoLojaDeTeste } from '../apoio/entregas';

const endereco = { cep: '01001000', logradouro: 'Praça da Sé', numero: '10', bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' } as const;

const servicos = [
  {
    nome: 'consultarCepRaio',
    chamar: () => consultarCepRaio('lanche-do-ze', '01001000'),
    metodo: 'GET',
    caminho: '/api/publico/lojas/lanche-do-ze/entrega/raio/cep/01001000',
    corpo: undefined,
    resposta: { situacao: 'encontrado', endereco: { cep: '01001000', logradouro: 'Praça da Sé', bairro: null, cidade: 'São Paulo', uf: 'SP' } },
    foraDoContrato: { situacao: 'encontrado', endereco: { cep: '01001000' } },
  },
  {
    nome: 'localizarEnderecoEntrega',
    chamar: () => localizarEnderecoEntrega('lanche-do-ze', endereco),
    metodo: 'POST',
    caminho: '/api/publico/lojas/lanche-do-ze/entrega/raio/localizacao',
    corpo: { endereco },
    resposta: { situacao: 'aproximado', coordenadas: pontoLojaDeTeste },
    foraDoContrato: { situacao: 'aproximado' },
  },
  {
    nome: 'obterEnderecoPorLocalizacao',
    chamar: () => obterEnderecoPorLocalizacao('lanche-do-ze', pontoLojaDeTeste),
    metodo: 'POST',
    caminho: '/api/publico/lojas/lanche-do-ze/entrega/raio/endereco-por-localizacao',
    corpo: { coordenadas: pontoLojaDeTeste },
    resposta: { situacao: 'encontrado', endereco: { ...enderecoDaSe, numero: '10' } },
    foraDoContrato: { situacao: 'encontrado', endereco: { ...enderecoDaSe, numero: 'dez' } },
  },
  {
    nome: 'calcularEntregaRaio',
    chamar: () => calcularEntregaRaio('lanche-do-ze', pontoLojaDeTeste),
    metodo: 'POST',
    caminho: '/api/publico/lojas/lanche-do-ze/entrega/raio/calculo',
    corpo: { pontoEntrega: pontoLojaDeTeste },
    resposta: { situacao: 'atendido', taxa: 700 },
    foraDoContrato: { situacao: 'atendido', taxa: 7.5 },
  },
] as const;

describe('serviços da entrega por raio (cliente final)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it.each(servicos)('$nome chama $metodo $caminho, com as coordenadas só no corpo e sem token', async ({ chamar, metodo, caminho, corpo, resposta }) => {
    const fetchSimulado = simularRespostasApi([200, resposta]);

    await chamar();

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}${caminho}`);
    expect(opcoes.method).toBe(metodo);
    expect(opcoes.body === undefined ? undefined : JSON.parse(String(opcoes.body))).toEqual(corpo);
    expect(cabecalhos.has('Authorization')).toBe(false);
    expect(url).not.toMatch(/latitude|longitude|-23\.55/u);
  });

  it.each(servicos)('$nome devolve a resposta validada pelo contrato', async ({ chamar, resposta }) => {
    simularRespostasApi([200, resposta]);

    await expect(chamar()).resolves.toEqual(resposta);
  });

  it.each(servicos)('$nome recusa uma resposta fora do contrato', async ({ chamar, foraDoContrato }) => {
    simularRespostasApi([200, foraDoContrato]);

    await expect(chamar()).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it.each(servicos)('$nome converte o erro da API em ErroApi', async ({ chamar }) => {
    simularRespostasApi([409, respostaErro('MODO_ENTREGA_DIFERENTE', 'O modo mudou.')]);

    const erro = await chamar().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'MODO_ENTREGA_DIFERENTE' });
  });
});
