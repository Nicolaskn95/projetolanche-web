import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import {
  avancarStatusPedido,
  cancelarPedidoLoja,
  listarCanceladosAutomaticamente,
  listarEstornosPix,
  listarPedidosPainel,
  recusarPedido,
} from '@/servicos/pedidos-painel.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { entregadorJoao } from '../apoio/entregas';
import { pedidoPainelEmPreparo, pedidoPainelNovo } from '../apoio/pedidos';

const id = pedidoPainelNovo.id;
const motivo = { motivo: 'Acabou o pão.' };

const servicos = [
  {
    nome: 'listarPedidosPainel',
    chamar: () => listarPedidosPainel('token-acesso'),
    resposta: { pedidos: [pedidoPainelNovo, pedidoPainelEmPreparo] },
    foraDoContrato: { pedidos: [{ ...pedidoPainelNovo, total: 4.5 }] },
    metodo: 'GET',
    caminho: '/api/painel/pedidos',
    corpoEnviado: undefined,
  },
  {
    nome: 'listarEstornosPix',
    chamar: () => listarEstornosPix('token-acesso'),
    resposta: { pedidos: [{ ...pedidoPainelNovo, status: 'recusado' }] },
    foraDoContrato: { pedidos: [{ ...pedidoPainelNovo, total: 4.5 }] },
    metodo: 'GET',
    caminho: '/api/painel/pedidos/estornos-pix',
    corpoEnviado: undefined,
  },
  {
    nome: 'listarCanceladosAutomaticamente',
    chamar: () => listarCanceladosAutomaticamente('token-acesso'),
    resposta: { pedidos: [{ ...pedidoPainelNovo, status: 'cancelado', origemCancelamento: 'falta_resposta' }] },
    foraDoContrato: { pedidos: [{ ...pedidoPainelNovo, origemCancelamento: 'outra' }] },
    metodo: 'GET',
    caminho: '/api/painel/pedidos/cancelados-automaticamente',
    corpoEnviado: undefined,
  },
  {
    nome: 'avancarStatusPedido',
    chamar: () => avancarStatusPedido('token-acesso', id, { status: 'confirmado' }),
    resposta: { ...pedidoPainelNovo, status: 'confirmado' },
    foraDoContrato: { ...pedidoPainelNovo, acoes: undefined },
    metodo: 'POST',
    caminho: `/api/painel/pedidos/${id}/status`,
    corpoEnviado: { status: 'confirmado' },
  },
  {
    nome: 'avancarStatusPedido com entregadorId',
    chamar: () =>
      avancarStatusPedido('token-acesso', pedidoPainelEmPreparo.id, {
        status: 'saiu_para_entrega',
        entregadorId: entregadorJoao.id,
      }),
    resposta: {
      ...pedidoPainelEmPreparo,
      status: 'saiu_para_entrega',
      entregador: { id: entregadorJoao.id, nome: entregadorJoao.nome },
    },
    foraDoContrato: { ...pedidoPainelEmPreparo, entregador: undefined },
    metodo: 'POST',
    caminho: `/api/painel/pedidos/${pedidoPainelEmPreparo.id}/status`,
    corpoEnviado: { status: 'saiu_para_entrega', entregadorId: entregadorJoao.id },
  },
  {
    nome: 'avancarStatusPedido sem entregador (entregadorId null)',
    chamar: () =>
      avancarStatusPedido('token-acesso', pedidoPainelEmPreparo.id, {
        status: 'saiu_para_entrega',
        entregadorId: null,
      }),
    resposta: { ...pedidoPainelEmPreparo, status: 'saiu_para_entrega', entregador: null },
    foraDoContrato: { ...pedidoPainelEmPreparo, entregador: { id: 'invalido', nome: 'X' } },
    metodo: 'POST',
    caminho: `/api/painel/pedidos/${pedidoPainelEmPreparo.id}/status`,
    corpoEnviado: { status: 'saiu_para_entrega', entregadorId: null },
  },
  {
    nome: 'recusarPedido',
    chamar: () => recusarPedido('token-acesso', id, motivo),
    resposta: { ...pedidoPainelNovo, status: 'recusado' },
    foraDoContrato: { ...pedidoPainelNovo, status: 'perdido' },
    metodo: 'POST',
    caminho: `/api/painel/pedidos/${id}/recusa`,
    corpoEnviado: motivo,
  },
  {
    nome: 'cancelarPedidoLoja',
    chamar: () => cancelarPedidoLoja('token-acesso', id, motivo),
    resposta: { ...pedidoPainelNovo, status: 'cancelado' },
    foraDoContrato: { ...pedidoPainelNovo, itens: [] },
    metodo: 'POST',
    caminho: `/api/painel/pedidos/${id}/cancelamento`,
    corpoEnviado: motivo,
  },
] as const;

describe('serviços dos pedidos do painel (Kanban)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it.each(servicos)(
    '$nome chama $metodo $caminho com o token da sessão, o corpo e sem identificador de loja',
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
    simularRespostasApi([422, respostaErro('TRANSICAO_STATUS_INVALIDA', 'O pedido já está Confirmado.')]);

    const erro = await chamar().catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'TRANSICAO_STATUS_INVALIDA', mensagem: 'O pedido já está Confirmado.' });
  });
});
