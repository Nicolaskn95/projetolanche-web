import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import {
  atualizarDadosLoja,
  atualizarHorariosLoja,
  obterLoja,
} from '@/servicos/lojas.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { entradaDadosLoja, lojaPreenchida } from '../apoio/lojas';

const entradaHorarios = { horarios: lojaPreenchida.horarios };

const servicos = [
  {
    nome: 'obterLoja',
    chamar: () => obterLoja('token-acesso'),
    metodo: 'GET',
    caminho: '/api/painel/loja',
    corpoEnviado: undefined,
  },
  {
    nome: 'atualizarDadosLoja',
    chamar: () => atualizarDadosLoja('token-acesso', entradaDadosLoja),
    metodo: 'PUT',
    caminho: '/api/painel/loja/dados',
    corpoEnviado: entradaDadosLoja,
  },
  {
    nome: 'atualizarHorariosLoja',
    chamar: () => atualizarHorariosLoja('token-acesso', entradaHorarios),
    metodo: 'PUT',
    caminho: '/api/painel/loja/horarios',
    corpoEnviado: entradaHorarios,
  },
] as const;

describe('serviços da loja', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it.each(servicos)(
    '$nome chama $metodo $caminho com o token da sessão, o corpo e sem identificador de loja',
    async ({ chamar, metodo, caminho, corpoEnviado }) => {
      const fetchSimulado = simularRespostasApi([200, lojaPreenchida]);

      await chamar();

      const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
      expect(url).toBe(`${URL_API_TESTE}${caminho}`);
      expect(opcoes.method).toBe(metodo);
      expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
      expect(opcoes.body).toBe(corpoEnviado === undefined ? undefined : JSON.stringify(corpoEnviado));
      expect(`${url} ${String(opcoes.body)}`).not.toContain('tenantId');
    },
  );

  it.each(servicos)('$nome devolve a loja validada pelo esquema', async ({ chamar }) => {
    simularRespostasApi([200, { ...lojaPreenchida, campoExtra: 'ignorado' }]);

    await expect(chamar()).resolves.toEqual(lojaPreenchida);
  });

  it.each(servicos)('$nome recusa uma loja fora do contrato', async ({ chamar }) => {
    simularRespostasApi([200, { ...lojaPreenchida, horarios: { sexta: [] } }]);

    await expect(chamar()).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it.each(servicos)('$nome converte a resposta de erro em ErroApi', async ({ chamar }) => {
    simularRespostasApi([401, respostaErro('NAO_AUTENTICADO', 'Mensagem da API.')]);

    const erro = await chamar().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'NAO_AUTENTICADO', mensagem: 'Mensagem da API.' });
  });
});
