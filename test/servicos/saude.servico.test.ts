import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import { consultarSaude } from '@/servicos/saude.servico';

import { configurarBaseApi, simularRespostaApi, URL_API_TESTE } from '../apoio/api';
import { erroInterno, saudeComRedisInoperante, saudeOperante } from '../apoio/saude';

describe('consultarSaude', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('chama GET /api/saude na base da API', async () => {
    const fetchSimulado = simularRespostaApi(200, saudeOperante);

    await consultarSaude();

    expect(fetchSimulado).toHaveBeenCalledOnce();
    const [url, opcoes] = fetchSimulado.mock.calls[0] as unknown as [URL, RequestInit];
    expect(String(url)).toBe(`${URL_API_TESTE}/api/saude`);
    expect(opcoes.method).toBe('GET');
  });

  it('devolve a situação de cada componente quando tudo está operante (200)', async () => {
    simularRespostaApi(200, saudeOperante);

    await expect(consultarSaude()).resolves.toEqual(saudeOperante);
  });

  it('devolve qual componente falhou quando a API responde 503 com o corpo de saúde', async () => {
    simularRespostaApi(503, saudeComRedisInoperante);

    const saude = await consultarSaude();

    expect(saude.situacao).toBe('inoperante');
    expect(saude.componentes.redis.situacao).toBe('inoperante');
  });

  it.each([200, 503])('recusa um corpo fora de saudeSaidaSchema com status %i', async (status) => {
    simularRespostaApi(status, { ...saudeOperante, situacao: 'mais_ou_menos' });

    await expect(consultarSaude()).rejects.toMatchObject({
      name: 'ErroRespostaForaDoContrato',
      status,
    });
  });

  it('lança ErroApi com código, mensagem e detalhes em outro status de erro', async () => {
    simularRespostaApi(500, erroInterno);

    const erro = await consultarSaude().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({
      status: 500,
      codigo: 'ERRO_INTERNO',
      mensagem: erroInterno.mensagem,
      message: erroInterno.mensagem,
      detalhes: [],
    });
  });

  it.each([
    ['um corpo de erro fora do contrato', 500, { erro: 'falhou' }],
    ['um corpo que não é JSON', 502, '<html>Bad Gateway</html>'],
    ['um corpo vazio', 500, ''],
  ])('lança ErroRespostaForaDoContrato para %s', async (_caso, status, corpo) => {
    simularRespostaApi(status, corpo);

    const erro = await consultarSaude().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroRespostaForaDoContrato);
    expect(erro).toMatchObject({ status });
  });
});
