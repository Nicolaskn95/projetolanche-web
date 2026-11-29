import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import {
  obterConfiguracaoPix,
  obterPixPlataforma,
  salvarConfiguracaoPix,
} from '@/servicos/configuracao-pix.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { pixPlataformaDesligado, pixPlataformaLigado } from '../apoio/pagamentos';

const foraDoContrato = { ativo: 'sim', provedor: 'mercado_pago' };

const servicos = [
  {
    nome: 'obterConfiguracaoPix',
    chamar: () => obterConfiguracaoPix('token-acesso'),
    resposta: pixPlataformaDesligado,
    metodo: 'GET',
    caminho: '/api/admin/configuracao-pix',
    corpo: undefined,
  },
  {
    nome: 'salvarConfiguracaoPix',
    chamar: () => salvarConfiguracaoPix('token-acesso', pixPlataformaLigado),
    resposta: pixPlataformaLigado,
    metodo: 'PUT',
    caminho: '/api/admin/configuracao-pix',
    corpo: pixPlataformaLigado,
  },
  {
    nome: 'obterPixPlataforma',
    chamar: () => obterPixPlataforma('token-acesso'),
    resposta: pixPlataformaDesligado,
    metodo: 'GET',
    caminho: '/api/painel/provedor-pix/plataforma',
    corpo: undefined,
  },
] as const;

describe('serviços da configuração de PIX da plataforma', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it.each(servicos)('$nome chama $metodo $caminho com o token e o corpo, sem identificador de loja', async (s) => {
    const fetchSimulado = simularRespostasApi([200, s.resposta]);

    await s.chamar();

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}${s.caminho}`);
    expect(opcoes.method).toBe(s.metodo);
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
    expect(opcoes.body === undefined ? undefined : JSON.parse(String(opcoes.body))).toEqual(s.corpo);
    expect(`${url} ${String(opcoes.body)}`).not.toContain('tenantId');
  });

  it.each(servicos)('$nome devolve a resposta validada pelo esquema', async (s) => {
    simularRespostasApi([200, s.resposta]);

    await expect(s.chamar()).resolves.toEqual(s.resposta);
  });

  it.each(servicos)('$nome recusa uma resposta fora do contrato', async (s) => {
    simularRespostasApi([200, foraDoContrato]);

    await expect(s.chamar()).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it.each(servicos)('$nome converte a resposta de erro em ErroApi pelo codigo', async (s) => {
    simularRespostasApi([403, respostaErro('ACESSO_NEGADO', 'Acesso negado.')]);

    const erro = await s.chamar().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'ACESSO_NEGADO', mensagem: 'Acesso negado.' });
  });
});
