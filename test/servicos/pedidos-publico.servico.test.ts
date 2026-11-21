import { beforeEach, describe, expect, it } from 'vitest';

import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import { criarPedido } from '@/servicos/pedidos-publico.servico';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, URL_API_TESTE } from '../apoio/api';
import { respostaErro } from '../apoio/autenticacao';
import { entradaPedido, pedidoCriado } from '../apoio/pedidos';

describe('criarPedido', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('envia POST para a loja do slug com o corpo do pedido, sem token nem identificador de loja', async () => {
    const fetchSimulado = simularRespostasApi([201, pedidoCriado]);

    await criarPedido('lanche-do-ze', entradaPedido);

    const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado);
    expect(url).toBe(`${URL_API_TESTE}/api/publico/lojas/lanche-do-ze/pedidos`);
    expect(opcoes.method).toBe('POST');
    expect(JSON.parse(String(opcoes.body))).toEqual(entradaPedido);
    expect(cabecalhos.has('Authorization')).toBe(false);
    expect(String(opcoes.body)).not.toContain('tenantId');
  });

  it('devolve o pedido criado validado pelo contrato', async () => {
    simularRespostasApi([201, pedidoCriado]);

    await expect(criarPedido('lanche-do-ze', entradaPedido)).resolves.toEqual(pedidoCriado);
  });

  it('recusa um pedido fora do contrato', async () => {
    simularRespostasApi([201, { ...pedidoCriado, tokenAcompanhamento: 'curto' }]);

    await expect(criarPedido('lanche-do-ze', entradaPedido)).rejects.toBeInstanceOf(ErroRespostaForaDoContrato);
  });

  it('converte a recusa da API em ErroApi', async () => {
    simularRespostasApi([409, respostaErro('LOJA_INDISPONIVEL', 'A loja pausou o recebimento de pedidos.')]);

    const erro = await criarPedido('lanche-do-ze', entradaPedido).catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ codigo: 'LOJA_INDISPONIVEL', mensagem: 'A loja pausou o recebimento de pedidos.' });
  });
});
