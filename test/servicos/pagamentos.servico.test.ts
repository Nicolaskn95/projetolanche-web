import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import {
  concluirConexaoProvedorPix,
  desconectarProvedorPix,
  iniciarConexaoProvedorPix,
  obterProvedorPix,
} from '@/servicos/pagamentos.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { CODIGO_OAUTH, conexaoConectada, ESTADO_OAUTH, URL_AUTORIZACAO } from '../apoio/pagamentos';

const entradaConclusao = { codigo: CODIGO_OAUTH, estado: ESTADO_OAUTH };

const servicos = [
  {
    nome: 'obterProvedorPix',
    chamar: () => obterProvedorPix('token-acesso'),
    resposta: conexaoConectada,
    foraDoContrato: { ...conexaoConectada, situacao: 'quebrado' },
    metodo: 'GET',
    caminho: '/api/painel/provedor-pix',
    corpoEnviado: undefined,
  },
  {
    nome: 'iniciarConexaoProvedorPix',
    chamar: () => iniciarConexaoProvedorPix('token-acesso'),
    resposta: { urlAutorizacao: URL_AUTORIZACAO },
    foraDoContrato: { urlAutorizacao: 'não é url' },
    metodo: 'POST',
    caminho: '/api/painel/provedor-pix/conexao/inicio',
    corpoEnviado: undefined,
  },
  {
    nome: 'concluirConexaoProvedorPix',
    chamar: () => concluirConexaoProvedorPix('token-acesso', entradaConclusao),
    resposta: conexaoConectada,
    foraDoContrato: { ...conexaoConectada, provedor: 'outro' },
    metodo: 'POST',
    caminho: '/api/painel/provedor-pix/conexao',
    corpoEnviado: entradaConclusao,
  },
] as const;

describe('serviços do provedor PIX', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it.each(servicos)(
    '$nome chama $metodo $caminho com o token da sessão e sem identificador de loja',
    async ({ chamar, resposta, metodo, caminho, corpoEnviado }) => {
      const fetchSimulado = simularRespostasApi([200, resposta]);

      await chamar();

      const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
      expect(url).toBe(`${URL_API_TESTE}${caminho}`);
      expect(opcoes.method).toBe(metodo);
      expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
      expect(opcoes.body).toBe(corpoEnviado === undefined ? undefined : JSON.stringify(corpoEnviado));
      expect(`${url} ${String(opcoes.body)}`).not.toContain('tenantId');
    },
  );

  it.each(servicos)('$nome devolve a resposta validada pelo esquema', async ({ chamar, resposta }) => {
    simularRespostasApi([200, resposta]);

    await expect(chamar()).resolves.toEqual(resposta);
  });

  it.each(servicos)('$nome recusa uma resposta fora do contrato', async ({ chamar, foraDoContrato }) => {
    simularRespostasApi([200, foraDoContrato]);

    await expect(chamar()).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it.each(servicos)('$nome converte a resposta de erro em ErroApi', async ({ chamar }) => {
    simularRespostasApi([502, respostaErro('PROVEDOR_PIX_INDISPONIVEL', 'Mensagem da API.')]);

    const erro = await chamar().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'PROVEDOR_PIX_INDISPONIVEL', mensagem: 'Mensagem da API.' });
  });
});

describe('desconectarProvedorPix', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('chama DELETE na conexão com o token da sessão, sem corpo nem identificador de loja, e resolve com 204', async () => {
    const fetchSimulado = simularRespostasApi([204]);

    await expect(desconectarProvedorPix('token-acesso')).resolves.toBeUndefined();

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/painel/provedor-pix/conexao`);
    expect(opcoes.method).toBe('DELETE');
    expect(opcoes.body).toBeUndefined();
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
  });

  it('converte PEDIDOS_PIX_AGUARDANDO_PAGAMENTO em ErroApi com o codigo e a mensagem', async () => {
    simularRespostasApi([409, respostaErro('PEDIDOS_PIX_AGUARDANDO_PAGAMENTO', 'Há pedido aguardando.')]);

    const erro = await desconectarProvedorPix('token-acesso').catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'PEDIDOS_PIX_AGUARDANDO_PAGAMENTO', mensagem: 'Há pedido aguardando.' });
  });
});
