import { beforeEach, describe, expect, it } from 'vitest';

import { buscarCardapioDaLoja } from '@/app/[slug]/cardapio-da-requisicao';

import { configurarBaseApi, simularRespostasApi } from '../../apoio/api';
import { cardapioLancheDoZe, erroLojaNaoEncontrada } from '../../apoio/cardapio-publico';

describe('buscarCardapioDaLoja', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('devolve o cardápio da loja do slug', async () => {
    simularRespostasApi([200, cardapioLancheDoZe]);

    await expect(buscarCardapioDaLoja('lanche-do-ze')).resolves.toEqual(cardapioLancheDoZe);
  });

  it('slug sem loja (LOJA_NAO_ENCONTRADA) dá null', async () => {
    simularRespostasApi([404, erroLojaNaoEncontrada]);

    await expect(buscarCardapioDaLoja('sem-loja')).resolves.toBeNull();
  });

  it('outro erro da API continua sendo erro', async () => {
    simularRespostasApi([500, { codigo: 'ERRO_INTERNO', mensagem: 'Falhou.', detalhes: [] }]);

    await expect(buscarCardapioDaLoja('lanche-do-ze')).rejects.toMatchObject({ codigo: 'ERRO_INTERNO' });
  });
});
