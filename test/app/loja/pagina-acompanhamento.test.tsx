import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { metadata } from '@/app/[slug]/pedidos/[token]/layout';
import PaginaAcompanhamento from '@/app/[slug]/pedidos/[token]/page';

import { chamadaFeita, configurarBaseApi, simularRespostasApi } from '../../apoio/api';
import { respostaErro } from '../../apoio/autenticacao';
import { cardapioLancheDoZe, erroLojaNaoEncontrada } from '../../apoio/cardapio-publico';
import { pedidoCriado, TOKEN_ACOMPANHAMENTO } from '../../apoio/pedidos';

function parametros(slug: string, token: string) {
  return Promise.resolve({ slug, token });
}

const NAO_ENCONTRADO = { digest: 'NEXT_HTTP_ERROR_FALLBACK;404' };

describe('página /[slug]/pedidos/[token]', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('lê no servidor a loja e o pedido do token e mostra o status', async () => {
    const fetchSimulado = simularRespostasApi([200, cardapioLancheDoZe], [200, pedidoCriado]);

    render(await PaginaAcompanhamento({ params: parametros('lanche-do-ze', TOKEN_ACOMPANHAMENTO) }));

    expect(chamadaFeita(fetchSimulado, 1).url).toContain(`/api/publico/lojas/lanche-do-ze/pedidos/${TOKEN_ACOMPANHAMENTO}`);
    expect(screen.getByRole('heading', { level: 1, name: 'Seu pedido' })).toBeVisible();
    expect(screen.getByRole('heading', { level: 2, name: 'Novo' })).toBeVisible();
  });

  it('token sem pedido responde 404', async () => {
    simularRespostasApi([200, cardapioLancheDoZe], [404, respostaErro('PEDIDO_NAO_ENCONTRADO')]);

    await expect(PaginaAcompanhamento({ params: parametros('lanche-do-ze', TOKEN_ACOMPANHAMENTO) })).rejects.toMatchObject(NAO_ENCONTRADO);
  });

  it('token fora do formato responde 404 sem perguntar o pedido à API', async () => {
    const fetchSimulado = simularRespostasApi([200, cardapioLancheDoZe]);

    await expect(PaginaAcompanhamento({ params: parametros('lanche-do-ze', 'curto') })).rejects.toMatchObject(NAO_ENCONTRADO);
    expect(fetchSimulado).toHaveBeenCalledTimes(1);
  });

  it('slug sem loja responde 404 sem perguntar o pedido', async () => {
    const fetchSimulado = simularRespostasApi([404, erroLojaNaoEncontrada]);

    await expect(PaginaAcompanhamento({ params: parametros('sem-loja', TOKEN_ACOMPANHAMENTO) })).rejects.toMatchObject(NAO_ENCONTRADO);
    expect(fetchSimulado).toHaveBeenCalledTimes(1);
  });

  it('outra falha da API segue adiante, sem virar 404', async () => {
    simularRespostasApi([200, cardapioLancheDoZe], [500, respostaErro('ERRO_INTERNO')]);

    await expect(PaginaAcompanhamento({ params: parametros('lanche-do-ze', TOKEN_ACOMPANHAMENTO) })).rejects.toMatchObject({ codigo: 'ERRO_INTERNO' });
  });

  it('não entra em buscador e não manda a URL no Referer (RF17, RNF08)', () => {
    expect(metadata).toMatchObject({ robots: { index: false, follow: false }, referrer: 'no-referrer' });
  });
});
