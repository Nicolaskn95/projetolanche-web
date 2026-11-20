import { describe, expect, it } from 'vitest';

import { ehFalhaDeConexao, ErroApi, ErroRespostaForaDoContrato, temCodigo } from '@/servicos/api/erro-api';

import { respostaErro } from '../../apoio/autenticacao';

describe('temCodigo', () => {
  it('reconhece um ErroApi com o código pedido', () => {
    expect(temCodigo(new ErroApi(401, respostaErro('NAO_AUTENTICADO')), 'NAO_AUTENTICADO')).toBe(true);
  });

  it('recusa um ErroApi com outro código', () => {
    expect(temCodigo(new ErroApi(401, respostaErro('SESSAO_INVALIDA')), 'NAO_AUTENTICADO')).toBe(false);
  });

  it('recusa um objeto que só imita o código, sem ser ErroApi', () => {
    expect(temCodigo({ codigo: 'NAO_AUTENTICADO' }, 'NAO_AUTENTICADO')).toBe(false);
  });
});

describe('ehFalhaDeConexao', () => {
  it.each([
    ['a requisição que não sai (o fetch lança TypeError)', new TypeError('Failed to fetch')],
    ['o erro 500 da API', new ErroApi(500, respostaErro('ERRO_INTERNO'))],
    ['o erro 503 da API', new ErroApi(503, respostaErro('ERRO_INTERNO'))],
    ['a página de erro 502 de um proxy, fora do contrato', new ErroRespostaForaDoContrato(502, undefined)],
  ])('reconhece %s', (_caso, erro) => {
    expect(ehFalhaDeConexao(erro)).toBe(true);
  });

  it.each([
    ['SESSAO_INVALIDA', new ErroApi(401, respostaErro('SESSAO_INVALIDA'))],
    ['o último status antes de 500', new ErroApi(499, respostaErro('ERRO_INTERNO'))],
    ['uma resposta 4xx fora do contrato', new ErroRespostaForaDoContrato(404, undefined)],
    ['um erro de programa que não é de rede', new Error('Falta o parâmetro de caminho id.')],
    ['um valor que não é erro', 'Failed to fetch'],
  ])('não trata como falha de conexão %s', (_caso, erro) => {
    expect(ehFalhaDeConexao(erro)).toBe(false);
  });
});
