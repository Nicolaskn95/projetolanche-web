import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import type { DefinicaoRota } from '@/contratos';
import {
  chamarRotaComCorpo,
  chamarRotaSemCorpo,
  enviar,
} from '@/servicos/api/cliente-http';
import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';

import {
  chamadaFeita,
  configurarBaseApi,
  simularRespostasApi,
  URL_API_TESTE,
} from '../../apoio/api';

const itemSchema = z.object({ nome: z.string().trim() });

/** Rotas de exemplo no formato dos contratos, só para exercitar o cliente. */
const rotaCriarItem = {
  metodo: 'POST',
  caminho: '/api/painel/itens',
  acesso: 'lojista',
  descricao: 'Exemplo com corpo JSON e resposta 201.',
  entrada: { corpo: itemSchema },
  saida: { status: 201, corpo: itemSchema },
  erros: ['VALIDACAO'],
} as const satisfies DefinicaoRota;

const rotaExcluirItem = {
  metodo: 'DELETE',
  caminho: '/api/painel/itens/:itemId/opcoes/:opcaoId',
  acesso: 'lojista',
  descricao: 'Exemplo com parâmetros de caminho e resposta 204.',
  entrada: {},
  saida: { status: 204 },
  erros: [],
} as const satisfies DefinicaoRota;

const rotaAutenticacao = {
  metodo: 'POST',
  caminho: '/api/autenticacao/exemplo',
  acesso: 'publico',
  descricao: 'Exemplo de rota de autenticação.',
  entrada: {},
  saida: { status: 204 },
  erros: [],
} as const satisfies DefinicaoRota;

const erroValidacao = {
  codigo: 'VALIDACAO',
  mensagem: 'Confira os campos informados.',
  detalhes: [{ campo: 'nome', mensagem: 'Informe o nome.' }],
};

describe('enviar', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('envia o corpo como JSON, com o método da rota e sem cache', async () => {
    const fetchSimulado = simularRespostasApi([201, { nome: 'X' }]);

    await enviar(rotaCriarItem, { corpo: { nome: 'Batata' } });

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/painel/itens`);
    expect(opcoes.method).toBe('POST');
    expect(opcoes.body).toBe('{"nome":"Batata"}');
    expect(opcoes.cache).toBe('no-store');
    expect(cabecalhos.get('Content-Type')).toBe('application/json');
    expect(cabecalhos.get('Accept')).toBe('application/json');
  });

  it('sem corpo não envia body nem Content-Type', async () => {
    const fetchSimulado = simularRespostasApi([204]);

    await enviar(rotaExcluirItem, { parametros: { itemId: 'a', opcaoId: 'b' } });

    const { opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(opcoes.body).toBeUndefined();
    expect(cabecalhos.has('Content-Type')).toBe(false);
  });

  it('troca cada parâmetro do caminho pelo valor, codificado', async () => {
    const fetchSimulado = simularRespostasApi([204]);

    await enviar(rotaExcluirItem, { parametros: { itemId: 'a b', opcaoId: 'c/d' } });

    expect(chamadaFeita(fetchSimulado).url).toBe(
      `${URL_API_TESTE}/api/painel/itens/a%20b/opcoes/c%2Fd`,
    );
  });

  it('recusa chamar a rota se faltar um parâmetro do caminho', async () => {
    const fetchSimulado = simularRespostasApi([204]);

    await expect(enviar(rotaExcluirItem, { parametros: { itemId: 'a' } })).rejects.toThrow(
      'opcaoId',
    );
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it('envia o token de acesso no cabeçalho Authorization: Bearer', async () => {
    const fetchSimulado = simularRespostasApi([201, { nome: 'X' }]);

    await enviar(rotaCriarItem, { corpo: {}, tokenAcesso: 'token-abc' });

    expect(chamadaFeita(fetchSimulado).cabecalhos.get('Authorization')).toBe('Bearer token-abc');
  });

  it('sem token de acesso não envia Authorization', async () => {
    const fetchSimulado = simularRespostasApi([201, { nome: 'X' }]);

    await enviar(rotaCriarItem, { corpo: {} });

    expect(chamadaFeita(fetchSimulado).cabecalhos.has('Authorization')).toBe(false);
  });

  it('inclui as credenciais (cookie de renovação) só nas rotas de autenticação', async () => {
    const fetchSimulado = simularRespostasApi([204], [201, { nome: 'X' }]);

    await enviar(rotaAutenticacao);
    await enviar(rotaCriarItem, { corpo: {} });

    expect(chamadaFeita(fetchSimulado, 0).opcoes.credentials).toBe('include');
    expect(chamadaFeita(fetchSimulado, 1).opcoes.credentials).toBeUndefined();
  });

  it('envia o arquivo em multipart/form-data, no campo dado, sem fixar o Content-Type', async () => {
    const fetchSimulado = simularRespostasApi([201, { nome: 'X' }]);
    const conteudo = new File(['imagem'], 'logo.webp', { type: 'image/webp' });

    await enviar(rotaCriarItem, { arquivo: { campo: 'arquivo', conteudo }, tokenAcesso: 't' });

    const { opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(opcoes.body).toBeInstanceOf(FormData);
    const formulario = opcoes.body as FormData;
    expect([...formulario.keys()]).toEqual(['arquivo']);
    const enviado = formulario.get('arquivo') as File;
    expect(enviado.name).toBe('logo.webp');
    expect(await enviado.text()).toBe('imagem');
    // O navegador põe o Content-Type com o separador (boundary) do multipart.
    expect(cabecalhos.has('Content-Type')).toBe(false);
    expect(cabecalhos.get('Authorization')).toBe('Bearer t');
  });

  it('com 204 não lê o corpo da resposta', async () => {
    simularRespostasApi([204]);
    const lerTexto = vi.spyOn(Response.prototype, 'text');
    const lerJson = vi.spyOn(Response.prototype, 'json');

    const resposta = await enviar(rotaExcluirItem, { parametros: { itemId: 'a', opcaoId: 'b' } });

    expect(resposta).toEqual({ status: 204, corpo: undefined });
    expect(lerTexto).not.toHaveBeenCalled();
    expect(lerJson).not.toHaveBeenCalled();
  });
});

describe('chamarRotaComCorpo', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('devolve o corpo validado pelo esquema de saída quando o status é o de sucesso', async () => {
    simularRespostasApi([201, { nome: '  Batata  ' }]);

    await expect(chamarRotaComCorpo(rotaCriarItem, { corpo: {} })).resolves.toEqual({
      nome: 'Batata',
    });
  });

  it('converte a resposta de erro em ErroApi com código, mensagem e detalhes', async () => {
    simularRespostasApi([400, erroValidacao]);

    const erro = await chamarRotaComCorpo(rotaCriarItem, { corpo: {} }).catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ status: 400, ...erroValidacao });
  });

  it('recusa um corpo de sucesso fora do contrato', async () => {
    simularRespostasApi([201, { nome: 7 }]);

    await expect(chamarRotaComCorpo(rotaCriarItem, { corpo: {} })).rejects.toBeInstanceOf(
      ErroRespostaForaDoContrato,
    );
  });

  it('trata como erro um status de sucesso diferente do previsto', async () => {
    simularRespostasApi([200, { nome: 'Batata' }]);

    await expect(chamarRotaComCorpo(rotaCriarItem, { corpo: {} })).rejects.toMatchObject({
      name: 'ErroRespostaForaDoContrato',
      status: 200,
    });
  });
});

describe('chamarRotaSemCorpo', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('resolve sem valor quando a API responde 204', async () => {
    simularRespostasApi([204]);

    await expect(
      chamarRotaSemCorpo(rotaExcluirItem, { parametros: { itemId: 'a', opcaoId: 'b' } }),
    ).resolves.toBeUndefined();
  });

  it('converte a resposta de erro em ErroApi', async () => {
    simularRespostasApi([400, erroValidacao]);

    await expect(chamarRotaSemCorpo(rotaAutenticacao)).rejects.toMatchObject({
      name: 'ErroApi',
      codigo: 'VALIDACAO',
    });
  });
});
