import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import { obterMetricasPlataforma } from '@/servicos/metricas.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { metricasPlataforma } from '../apoio/metricas';

describe('obterMetricasPlataforma', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('chama GET /api/admin/metricas com o token, sem corpo nem identificador de loja', async () => {
    const fetchSimulado = simularRespostasApi([200, metricasPlataforma]);

    await obterMetricasPlataforma('token-acesso');

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/admin/metricas`);
    expect(opcoes.method).toBe('GET');
    expect(cabecalhos.get('Authorization')).toBe('Bearer token-acesso');
    expect(opcoes.body).toBeUndefined();
  });

  it('devolve a resposta validada pelo esquema', async () => {
    simularRespostasApi([200, metricasPlataforma]);

    await expect(obterMetricasPlataforma('token-acesso')).resolves.toEqual(metricasPlataforma);
  });

  it('recusa uma resposta fora do contrato', async () => {
    simularRespostasApi([200, { ...metricasPlataforma, totalPedidos: -1 }]);

    await expect(obterMetricasPlataforma('token-acesso')).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it('converte a resposta de erro em ErroApi pelo codigo', async () => {
    simularRespostasApi([403, respostaErro('ACESSO_NEGADO', 'Acesso negado.')]);

    const erro = await obterMetricasPlataforma('token-acesso').catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'ACESSO_NEGADO' });
  });
});
