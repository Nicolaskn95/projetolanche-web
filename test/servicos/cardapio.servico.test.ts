import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import {
  atualizarCategoria,
  atualizarGrupoOpcoes,
  atualizarProduto,
  criarCategoria,
  criarGrupoOpcoes,
  criarProduto,
  definirCategoriaAtiva,
  definirOpcaoEsgotada,
  definirProdutoEsgotado,
  enviarFotoProduto,
  excluirCategoria,
  excluirGrupoOpcoes,
  excluirProduto,
  obterCardapioPainel,
  ordenarCategorias,
  ordenarProdutos,
  removerFotoProduto,
} from '@/servicos/cardapio.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import {
  cardapioPreenchido,
  categoriaLanches,
  categoriaPorcoes,
  grupoAdicionais,
  produtoXSalada,
} from '../apoio/cardapio';

const { id } = categoriaLanches;
const grupoId = grupoAdicionais.id;
const opcaoId = grupoAdicionais.opcoes[0].id;
const produtoId = produtoXSalada.id;
const corpoProduto = {
  categoriaId: id,
  nome: 'X-Salada',
  descricao: 'Pão, hambúrguer, queijo, alface e tomate.',
  preco: 2500,
  gruposOpcoesIds: [grupoId],
};
const corpoGrupo = {
  nome: 'Adicionais',
  minimo: 0,
  maximo: 3,
  opcoes: [{ nome: 'Bacon', precoAdicional: 400, esgotada: false }],
};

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
  {
    nome: 'criarGrupoOpcoes',
    chamar: () => criarGrupoOpcoes('token-acesso', corpoGrupo),
    metodo: 'POST',
    caminho: '/api/painel/cardapio/grupos-opcoes',
    status: 201,
    corpoEnviado: corpoGrupo,
    resposta: grupoAdicionais,
    respostaForaDoContrato: { ...grupoAdicionais, quantidadeProdutos: -1 },
  },
  {
    nome: 'atualizarGrupoOpcoes',
    chamar: () =>
      atualizarGrupoOpcoes('token-acesso', grupoId, {
        ...corpoGrupo,
        opcoes: [{ id: opcaoId, nome: 'Bacon', precoAdicional: 400, esgotada: false }],
      }),
    metodo: 'PUT',
    caminho: `/api/painel/cardapio/grupos-opcoes/${grupoId}`,
    status: 200,
    corpoEnviado: { ...corpoGrupo, opcoes: [{ id: opcaoId, nome: 'Bacon', precoAdicional: 400, esgotada: false }] },
    resposta: grupoAdicionais,
    respostaForaDoContrato: { ...grupoAdicionais, opcoes: [{ nome: 'Sem id' }] },
  },
  {
    nome: 'definirOpcaoEsgotada',
    chamar: () => definirOpcaoEsgotada('token-acesso', grupoId, opcaoId, { esgotada: true }),
    metodo: 'PATCH',
    caminho: `/api/painel/cardapio/grupos-opcoes/${grupoId}/opcoes/${opcaoId}/esgotada`,
    status: 200,
    corpoEnviado: { esgotada: true },
    resposta: grupoAdicionais,
    respostaForaDoContrato: { ...grupoAdicionais, maximo: 0 },
  },
  {
    nome: 'criarProduto',
    chamar: () => criarProduto('token-acesso', corpoProduto),
    metodo: 'POST',
    caminho: '/api/painel/cardapio/produtos',
    status: 201,
    corpoEnviado: corpoProduto,
    resposta: produtoXSalada,
    respostaForaDoContrato: { ...produtoXSalada, preco: 25.5 },
  },
  {
    nome: 'atualizarProduto',
    chamar: () => atualizarProduto('token-acesso', produtoId, corpoProduto),
    metodo: 'PUT',
    caminho: `/api/painel/cardapio/produtos/${produtoId}`,
    status: 200,
    corpoEnviado: corpoProduto,
    resposta: produtoXSalada,
    respostaForaDoContrato: { ...produtoXSalada, fotoUrl: 'sem-url' },
  },
  {
    nome: 'definirProdutoEsgotado',
    chamar: () => definirProdutoEsgotado('token-acesso', produtoId, { esgotado: true }),
    metodo: 'PATCH',
    caminho: `/api/painel/cardapio/produtos/${produtoId}/esgotado`,
    status: 200,
    corpoEnviado: { esgotado: true },
    resposta: { ...produtoXSalada, esgotado: true },
    respostaForaDoContrato: { ...produtoXSalada, esgotado: 'sim' },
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
  {
    nome: 'excluirGrupoOpcoes',
    chamar: () => excluirGrupoOpcoes('token-acesso', grupoId),
    metodo: 'DELETE',
    caminho: `/api/painel/cardapio/grupos-opcoes/${grupoId}`,
    corpoEnviado: undefined,
  },
  {
    nome: 'excluirProduto',
    chamar: () => excluirProduto('token-acesso', produtoId),
    metodo: 'DELETE',
    caminho: `/api/painel/cardapio/produtos/${produtoId}`,
    corpoEnviado: undefined,
  },
  {
    nome: 'ordenarProdutos',
    chamar: () => ordenarProdutos('token-acesso', id, { ids: [produtoId] }),
    metodo: 'PUT',
    caminho: `/api/painel/cardapio/ordenacao/categorias/${id}/produtos`,
    corpoEnviado: { ids: [produtoId] },
  },
  {
    nome: 'removerFotoProduto',
    chamar: () => removerFotoProduto('token-acesso', produtoId),
    metodo: 'DELETE',
    caminho: `/api/painel/cardapio/produtos/${produtoId}/foto`,
    corpoEnviado: undefined,
  },
] as const;

const foto = new File([new Uint8Array(3)], 'foto.webp', { type: 'image/webp' });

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
    [
      'atualizarGrupoOpcoes',
      () => atualizarGrupoOpcoes('token-acesso', grupoId, corpoGrupo),
      404,
      'OPCAO_NAO_ENCONTRADA',
    ],
    ['excluirGrupoOpcoes', () => excluirGrupoOpcoes('token-acesso', grupoId), 404, 'GRUPO_OPCOES_NAO_ENCONTRADO'],
    ['criarProduto', () => criarProduto('token-acesso', corpoProduto), 404, 'GRUPO_OPCOES_NAO_ENCONTRADO'],
    ['atualizarProduto', () => atualizarProduto('token-acesso', produtoId, corpoProduto), 404, 'CATEGORIA_NAO_ENCONTRADA'],
    ['ordenarProdutos', () => ordenarProdutos('token-acesso', id, { ids: [produtoId] }), 422, 'ORDEM_INVALIDA'],
    ['enviarFotoProduto', () => enviarFotoProduto('token-acesso', produtoId, foto), 413, 'IMAGEM_MUITO_GRANDE'],
    ['enviarFotoProduto', () => enviarFotoProduto('token-acesso', produtoId, foto), 415, 'FORMATO_IMAGEM_INVALIDO'],
    ['removerFotoProduto', () => removerFotoProduto('token-acesso', produtoId), 404, 'PRODUTO_NAO_ENCONTRADO'],
  ] as const)('%s converte o erro %i em ErroApi %s', async (_nome, chamar, status, codigo) => {
    simularRespostasApi([status, respostaErro(codigo, 'Mensagem da API.')]);

    await expect(chamar()).rejects.toMatchObject({ codigo, status });
  });
});

describe('serviço da foto do produto', () => {
  const produtoComFoto = { ...produtoXSalada, fotoUrl: 'http://imagens.teste/loja/produtos/p/a.webp' };

  beforeEach(() => {
    configurarBaseApi();
  });

  it('enviarFotoProduto envia o arquivo no campo do contrato, com o token, e devolve o produto validado', async () => {
    const fetchSimulado = simularRespostasApi([200, { ...produtoComFoto, campoExtra: 'ignorado' }]);

    await expect(enviarFotoProduto('token-acesso', produtoId, foto)).resolves.toEqual(produtoComFoto);

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/painel/cardapio/produtos/${produtoId}/foto`);
    expect(opcoes.method).toBe('PUT');
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
    const formulario = opcoes.body as FormData;
    expect([...formulario.keys()]).toEqual(['arquivo']);
    expect(formulario.get('arquivo')).toBeInstanceOf(File);
    expect(url).not.toContain('tenantId');
  });

  it('enviarFotoProduto recusa uma resposta fora do contrato', async () => {
    simularRespostasApi([200, { ...produtoComFoto, fotoUrl: 'sem url' }]);

    await expect(enviarFotoProduto('token-acesso', produtoId, foto)).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });
});
