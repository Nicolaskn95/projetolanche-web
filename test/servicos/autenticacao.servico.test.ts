import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CodigoErro } from '@/contratos';
import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import {
  cadastrarLojista,
  entrar,
  redefinirSenha,
  renovarSessao,
  sair,
  solicitarRecuperacaoSenha,
} from '@/servicos/autenticacao.servico';

import {
  chamadaFeita,
  configurarBaseApi,
  simularRespostasApi,
  URL_API_TESTE,
} from '../apoio/api';
import {
  entradaCadastro,
  respostaErro,
  sessaoLojista,
  sessaoSuperAdmin,
} from '../apoio/autenticacao';

interface CasoServico {
  readonly nome: string;
  readonly chamar: () => Promise<unknown>;
  readonly caminho: string;
  /** Corpo que deve ir para a API, ou `undefined` se a rota não tem corpo. */
  readonly corpoEnviado: unknown;
  readonly codigoErro: CodigoErro;
}

const entradaEntrar = { email: 'ze@lanche.com', senha: 'senha' };
const entradaRecuperacao = { email: 'ze@lanche.com' };
const entradaRedefinicao = { token: 'token-do-link', novaSenha: 'Senha-nova-forte1' };

const servicosComSessao = [
  {
    nome: 'cadastrarLojista',
    chamar: () => cadastrarLojista(entradaCadastro),
    caminho: '/api/autenticacao/cadastro',
    corpoEnviado: entradaCadastro,
    codigoErro: 'SLUG_INDISPONIVEL',
    status: 201,
    sessao: sessaoLojista,
  },
  {
    nome: 'entrar',
    chamar: () => entrar(entradaEntrar),
    caminho: '/api/autenticacao/entrar',
    corpoEnviado: entradaEntrar,
    codigoErro: 'CREDENCIAIS_INVALIDAS',
    status: 200,
    sessao: sessaoSuperAdmin,
  },
  {
    nome: 'renovarSessao',
    chamar: () => renovarSessao(),
    caminho: '/api/autenticacao/renovar',
    corpoEnviado: undefined,
    codigoErro: 'SESSAO_INVALIDA',
    status: 200,
    sessao: sessaoLojista,
  },
] as const;

const servicosSemCorpo = [
  {
    nome: 'sair',
    chamar: () => sair(),
    caminho: '/api/autenticacao/sair',
    corpoEnviado: undefined,
    codigoErro: 'ERRO_INTERNO',
  },
  {
    nome: 'solicitarRecuperacaoSenha',
    chamar: () => solicitarRecuperacaoSenha(entradaRecuperacao),
    caminho: '/api/autenticacao/recuperacao-senha',
    corpoEnviado: entradaRecuperacao,
    codigoErro: 'LIMITE_REQUISICOES',
  },
  {
    nome: 'redefinirSenha',
    chamar: () => redefinirSenha(entradaRedefinicao),
    caminho: '/api/autenticacao/redefinicao-senha',
    corpoEnviado: entradaRedefinicao,
    codigoErro: 'TOKEN_REDEFINICAO_INVALIDO',
  },
] as const satisfies readonly CasoServico[];

const todosServicos: readonly CasoServico[] = [...servicosComSessao, ...servicosSemCorpo];

describe('serviços de autenticação', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it.each(todosServicos)(
    '$nome chama POST $caminho com o corpo da entrada e as credenciais',
    async ({ chamar, caminho, corpoEnviado }) => {
      const fetchSimulado = simularRespostasApi([500, respostaErro('ERRO_INTERNO')]);

      await chamar().catch(() => undefined);

      const { url, opcoes } = chamadaFeita(fetchSimulado);
      expect(url).toBe(`${URL_API_TESTE}${caminho}`);
      expect(opcoes.method).toBe('POST');
      expect(opcoes.credentials).toBe('include');
      expect(opcoes.body).toBe(corpoEnviado === undefined ? undefined : JSON.stringify(corpoEnviado));
    },
  );

  it.each(todosServicos)(
    '$nome converte a resposta de erro em ErroApi com o código $codigoErro',
    async ({ chamar, codigoErro }) => {
      const status = codigoErro === 'ERRO_INTERNO' ? 500 : 409;
      simularRespostasApi([status, respostaErro(codigoErro, 'Mensagem da API.')]);

      const erro = await chamar().catch((e: unknown) => e);

      expect(erro).toBeInstanceOf(ErroApi);
      expect(erro).toMatchObject({ codigo: codigoErro, mensagem: 'Mensagem da API.', detalhes: [] });
    },
  );

  it.each(servicosComSessao)(
    '$nome devolve a sessão validada pelo esquema',
    async ({ chamar, status, sessao }) => {
      simularRespostasApi([status, { ...sessao, campoExtra: 'ignorado' }]);

      await expect(chamar()).resolves.toEqual(sessao);
    },
  );

  it.each(servicosComSessao)(
    '$nome recusa uma sessão fora do contrato',
    async ({ chamar, status, sessao }) => {
      simularRespostasApi([status, { ...sessao, validadeSegundos: 0 }]);

      await expect(chamar()).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
    },
  );

  it('cadastrarLojista recusa uma sessão de Super Admin, que o cadastro nunca devolve', async () => {
    simularRespostasApi([201, sessaoSuperAdmin]);

    await expect(cadastrarLojista(entradaCadastro)).rejects.toBeInstanceOf(
      ErroRespostaForaDoContrato,
    );
  });

  it.each(servicosSemCorpo)('$nome resolve com 204 sem ler o corpo', async ({ chamar }) => {
    simularRespostasApi([204]);
    const lerTexto = vi.spyOn(Response.prototype, 'text');

    await expect(chamar()).resolves.toBeUndefined();
    expect(lerTexto).not.toHaveBeenCalled();
  });

  it.each(servicosSemCorpo)(
    '$nome recusa um status de sucesso diferente de 204',
    async ({ chamar }) => {
      simularRespostasApi([200, {}]);

      await expect(chamar()).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
    },
  );
});
