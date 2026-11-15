import { beforeEach, describe, expect, it } from 'vitest';

import { obterCardapioPublico } from '@/servicos/cardapio-publico.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { cardapioLancheDoZe, erroLojaNaoEncontrada } from '../apoio/cardapio-publico';

describe('obterCardapioPublico', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('chama GET /api/publico/lojas/:slug/cardapio sem cache e sem token', async () => {
    const fetchSimulado = simularRespostasApi([200, cardapioLancheDoZe]);

    await obterCardapioPublico('lanche-do-ze');

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/publico/lojas/lanche-do-ze/cardapio`);
    expect(opcoes.method).toBe('GET');
    expect(opcoes.cache).toBe('no-store');
    expect(cabecalhos.has('Authorization')).toBe(false);
  });

  it('devolve a loja e as categorias validadas pelo contrato', async () => {
    simularRespostasApi([200, cardapioLancheDoZe]);

    await expect(obterCardapioPublico('lanche-do-ze')).resolves.toEqual(cardapioLancheDoZe);
  });

  it('lança o erro da API com o código LOJA_NAO_ENCONTRADA', async () => {
    simularRespostasApi([404, erroLojaNaoEncontrada]);

    await expect(obterCardapioPublico('sem-loja')).rejects.toMatchObject({
      name: 'ErroApi',
      status: 404,
      codigo: 'LOJA_NAO_ENCONTRADA',
    });
  });

  it('recusa uma cor fora de corHexSchema', async () => {
    const corInvalida = { ...cardapioLancheDoZe.loja, corPrincipal: 'red;}body{' };
    simularRespostasApi([200, { ...cardapioLancheDoZe, loja: corInvalida }]);

    await expect(obterCardapioPublico('lanche-do-ze')).rejects.toMatchObject({
      name: 'ErroRespostaForaDoContrato',
    });
  });
});
