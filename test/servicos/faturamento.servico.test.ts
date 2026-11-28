import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import { obterFaturamentoMes } from '@/servicos/faturamento.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { faturamentoNovembro } from '../apoio/faturamento';

describe('serviço de faturamento (RF13)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('sem mês chama GET sem query string, com o token e sem tenantId', async () => {
    const fetchSimulado = simularRespostasApi([200, faturamentoNovembro]);

    await obterFaturamentoMes('token-acesso');

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/painel/faturamento`);
    expect(opcoes.method).toBe('GET');
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
  });

  it('com mês envia só ?mes=', async () => {
    const fetchSimulado = simularRespostasApi([200, faturamentoNovembro]);

    await obterFaturamentoMes('token-acesso', '2026-10');

    expect(chamadaFeita(fetchSimulado).url).toBe(`${URL_API_TESTE}/api/painel/faturamento?mes=2026-10`);
  });

  it('devolve a resposta validada pelo esquema', async () => {
    simularRespostasApi([200, faturamentoNovembro]);

    await expect(obterFaturamentoMes('token-acesso')).resolves.toEqual(faturamentoNovembro);
  });

  it('recusa uma resposta fora do contrato', async () => {
    simularRespostasApi([200, { ...faturamentoNovembro, mes: 'novembro' }]);

    await expect(obterFaturamentoMes('token-acesso')).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it('converte a resposta de erro em ErroApi', async () => {
    simularRespostasApi([400, respostaErro('VALIDACAO', 'Mês inválido.')]);

    const erro = await obterFaturamentoMes('token-acesso').catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'VALIDACAO', mensagem: 'Mês inválido.' });
  });
});
