import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import {
  atualizarCategoria,
  criarCategoria,
  definirCategoriaAtiva,
  excluirCategoria,
  obterCardapioPainel,
  ordenarCategorias,
} from '@/servicos/cardapio.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { cardapioPreenchido, categoriaLanches, categoriaPorcoes } from '../apoio/cardapio';

const { id } = categoriaLanches;

const servicosComCorpo = [
  {
    nome: 'obterCardapioPainel',
    chamar: () => obterCardapioPainel('token-acesso'),
    metodo: 'GET',
    caminho: '/api/painel/cardapio',
    status: 200,
    corpoEnviado: undefined,
    resposta: cardapioPreenchido,
    respostaForaDoContrato: { ...cardapioPreenchido, categorias: [{ nome: 'Sem id' }] },
  },
  {
    nome: 'criarCategoria',
    chamar: () => criarCategoria('token-acesso', { nome: 'Lanches' }),
    metodo: 'POST',
    caminho: '/api/painel/cardapio/categorias',
    status: 201,
    corpoEnviado: { nome: 'Lanches' },
    resposta: categoriaLanches,
    respostaForaDoContrato: { ...categoriaLanches, ativa: 'sim' },
  },
  {
    nome: 'atualizarCategoria',
    chamar: () => atualizarCategoria('token-acesso', id, { nome: 'Lanches' }),
    metodo: 'PUT',
    caminho: `/api/painel/cardapio/categorias/${id}`,
    status: 200,
    corpoEnviado: { nome: 'Lanches' },
    resposta: categoriaLanches,
    respostaForaDoContrato: { ...categoriaLanches, ordem: -1 },
  },
  {
    nome: 'definirCategoriaAtiva',
    chamar: () => definirCategoriaAtiva('token-acesso', categoriaPorcoes.id, { ativa: false }),
    metodo: 'PATCH',
    caminho: `/api/painel/cardapio/categorias/${categoriaPorcoes.id}/ativa`,
    status: 200,
    corpoEnviado: { ativa: false },
    resposta: categoriaPorcoes,
    respostaForaDoContrato: { ...categoriaPorcoes, id: 'curto' },
  },
] as const;

const servicosSemCorpo = [
  {
    nome: 'excluirCategoria',
    chamar: () => excluirCategoria('token-acesso', id),
    metodo: 'DELETE',
    caminho: `/api/painel/cardapio/categorias/${id}`,
    corpoEnviado: undefined,
  },
  {
    nome: 'ordenarCategorias',
    chamar: () => ordenarCategorias('token-acesso', { ids: [categoriaPorcoes.id, id] }),
    metodo: 'PUT',
    caminho: '/api/painel/cardapio/ordenacao/categorias',
    corpoEnviado: { ids: [categoriaPorcoes.id, id] },
  },
] as const;

const todos = [...servicosComCorpo, ...servicosSemCorpo];

describe('serviços do cardápio do painel', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it.each(servicosComCorpo)(
    '$nome chama $metodo $caminho com o token, o corpo e sem identificador de loja',
    async ({ chamar, metodo, caminho, status, corpoEnviado, resposta }) => {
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

  it.each(servicosComCorpo)('$nome devolve a resposta validada pelo esquema', async ({ chamar, status, resposta }) => {
    simularRespostasApi([status, { ...resposta, campoExtra: 'ignorado' }]);

    await expect(chamar()).resolves.toEqual(resposta);
  });

  it.each(servicosComCorpo)(
    '$nome recusa uma resposta fora do contrato',
    async ({ chamar, status, respostaForaDoContrato }) => {
      simularRespostasApi([status, respostaForaDoContrato]);

      await expect(chamar()).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
    },
  );

  it.each(servicosSemCorpo)(
    '$nome chama $metodo $caminho com o token e resolve com 204',
    async ({ chamar, metodo, caminho, corpoEnviado }) => {
      const fetchSimulado = simularRespostasApi([204]);

      await expect(chamar()).resolves.toBeUndefined();

      const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
      expect(url).toBe(`${URL_API_TESTE}${caminho}`);
      expect(opcoes.method).toBe(metodo);
      expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
      expect(opcoes.body).toBe(corpoEnviado === undefined ? undefined : JSON.stringify(corpoEnviado));
      expect(`${url} ${String(opcoes.body)}`).not.toContain('tenantId');
    },
  );

  it.each(todos)('$nome converte a resposta de erro em ErroApi', async ({ chamar }) => {
    simularRespostasApi([401, respostaErro('NAO_AUTENTICADO', 'Mensagem da API.')]);

    const erro = await chamar().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'NAO_AUTENTICADO', mensagem: 'Mensagem da API.' });
  });

  it.each([
    ['excluirCategoria', () => excluirCategoria('token-acesso', id), 409, 'CATEGORIA_COM_PRODUTOS'],
    ['ordenarCategorias', () => ordenarCategorias('token-acesso', { ids: [id] }), 422, 'ORDEM_INVALIDA'],
  ] as const)('%s converte o erro %i em ErroApi %s', async (_nome, chamar, status, codigo) => {
    simularRespostasApi([status, respostaErro(codigo, 'Mensagem da API.')]);

    await expect(chamar()).rejects.toMatchObject({ codigo, status });
  });
});
