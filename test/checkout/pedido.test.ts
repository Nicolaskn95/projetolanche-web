import { describe, expect, it } from 'vitest';

import { linhaDoItem } from '@/carrinho/carrinho';
import { errosDoPedido, itensDoPedido, situacaoDoEnvio } from '@/checkout/pedido';
import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';

import { respostaErro } from '../apoio/autenticacao';
import { cardapioLancheDoZe, cardapioFechadoSemLogo, produtoMonteSeuLanche, produtoRefrigerante } from '../apoio/cardapio-publico';

describe('itensDoPedido', () => {
  it('leva produto, quantidade, cada opção pelo grupo e o preço que o cliente viu', () => {
    const [pao, adicionais] = produtoMonteSeuLanche.gruposOpcoes;
    const escolhas = { [pao.id]: [pao.opcoes[1].id], [adicionais.id]: adicionais.opcoes.slice(0, 2).map((opcao) => opcao.id) };
    const linha = { ...linhaDoItem(produtoMonteSeuLanche, escolhas, 'l1'), quantidade: 3, observacao: 'sem picles' };

    expect(itensDoPedido([linha])).toEqual([
      {
        produtoId: produtoMonteSeuLanche.id,
        quantidade: 3,
        observacao: 'sem picles',
        opcoes: [
          { grupoId: pao.id, opcaoId: pao.opcoes[1].id },
          ...adicionais.opcoes.slice(0, 2).map((opcao) => ({ grupoId: adicionais.id, opcaoId: opcao.id })),
        ],
        precoUnitarioEsperado: linha.precoUnitario,
      },
    ]);
  });

  it.each(['', '   '])('observação vazia (%j) vai como nula', (observacao) => {
    const linha = { ...linhaDoItem(produtoRefrigerante, {}, 'l1'), observacao };

    expect(itensDoPedido([linha])[0]).toMatchObject({ observacao: null, opcoes: [] });
  });
});

describe('situacaoDoEnvio', () => {
  const loja = cardapioLancheDoZe.loja;
  const cliente = { nome: 'Ana Souza', whatsapp: '11987654321' };
  const retirada = { tipo: 'retirada' } as const;

  it('com tudo pronto, pode enviar com o cliente e a entrega', () => {
    expect(situacaoDoEnvio({ loja, tipo: 'retirada', subtotal: 100, cliente, entrega: retirada })).toEqual({
      pode: true,
      dados: { cliente, entrega: retirada },
    });
  });

  it('a loja sem receber pedidos bloqueia antes de tudo (RF20)', () => {
    expect(situacaoDoEnvio({ loja: cardapioFechadoSemLogo.loja, tipo: null, subtotal: 0, cliente: null, entrega: null })).toEqual({
      pode: false,
      motivo: { tipo: 'loja' },
    });
  });

  it('no Delivery, abaixo do mínimo, diz quanto falta (RF25)', () => {
    expect(situacaoDoEnvio({ loja, tipo: 'delivery', subtotal: 1250, cliente, entrega: retirada })).toEqual({
      pode: false,
      motivo: { tipo: 'minimo', falta: 750, minimo: 2000 },
    });
  });

  it('no Delivery, com o subtotal igual ao mínimo, pode enviar', () => {
    expect(situacaoDoEnvio({ loja, tipo: 'delivery', subtotal: 2000, cliente, entrega: retirada })).toMatchObject({ pode: true });
  });

  it('na Retirada não há mínimo (E2-5)', () => {
    expect(situacaoDoEnvio({ loja, tipo: 'retirada', subtotal: 1, cliente, entrega: retirada })).toMatchObject({ pode: true });
  });

  it('com o cupom sendo conferido, bloqueia por último, com o motivo do cupom (RF18)', () => {
    expect(situacaoDoEnvio({ loja, tipo: 'retirada', subtotal: 3000, cliente, entrega: retirada, cupomConferindo: true })).toEqual({
      pode: false,
      motivo: { tipo: 'cupom' },
    });
    expect(situacaoDoEnvio({ loja, tipo: 'retirada', subtotal: 3000, cliente: null, entrega: null, cupomConferindo: true })).toMatchObject({
      motivo: { tipo: 'etapas' },
    });
  });

  it.each([
    ['sem os dados do cliente', null, retirada],
    ['sem a entrega concluída', cliente, null],
  ])('%s, falta preencher', (_caso, quem, entrega) => {
    expect(situacaoDoEnvio({ loja, tipo: 'retirada', subtotal: 3000, cliente: quem, entrega })).toEqual({
      pode: false,
      motivo: { tipo: 'etapas' },
    });
  });
});

describe('errosDoPedido (seção 5.6)', () => {
  const enviados = ['linha-a', 'linha-b', 'linha-c'];

  function erroApi(codigo: Parameters<typeof respostaErro>[0], detalhes: { campo: string; mensagem: string }[] = [], status = 409) {
    return new ErroApi(status, { ...respostaErro(codigo, `Mensagem de ${codigo}.`), detalhes });
  }

  it('CARRINHO_DESATUALIZADO põe cada detalhe na linha do índice enviado e pede para recarregar', () => {
    const erro = erroApi('CARRINHO_DESATUALIZADO', [
      { campo: 'itens.2', mensagem: 'Refrigerante lata esgotou.' },
      { campo: 'itens.0', mensagem: 'O preço de X-Burguer mudou de R$ 20,00 para R$ 22,00.' },
    ]);

    expect(errosDoPedido(erro, enviados)).toEqual({
      geral: 'Mensagem de CARRINHO_DESATUALIZADO.',
      linhas: { 'linha-c': 'Refrigerante lata esgotou.', 'linha-a': 'O preço de X-Burguer mudou de R$ 20,00 para R$ 22,00.' },
      recarregar: true,
      tentarDeNovo: false,
    });
  });

  it('ignora detalhe que não é de uma linha enviada', () => {
    const erro = erroApi('VALIDACAO', [
      { campo: 'itens', mensagem: 'Total alto demais.' },
      { campo: 'itens.7', mensagem: 'Não existe.' },
      { campo: 'itens.1.quantidade', mensagem: 'Quantidade inválida.' },
    ], 400);

    expect(errosDoPedido(erro, enviados)).toEqual({ geral: 'Mensagem de VALIDACAO.', linhas: {}, recarregar: false, tentarDeNovo: false });
  });

  it('LOJA_INDISPONIVEL mostra a mensagem e pede para recarregar', () => {
    expect(errosDoPedido(erroApi('LOJA_INDISPONIVEL'), enviados)).toMatchObject({
      geral: 'Mensagem de LOJA_INDISPONIVEL.',
      recarregar: true,
    });
  });

  it.each([
    ['BAIRRO_NAO_ATENDIDO', 'bairro'],
    ['ENDERECO_FORA_DO_RAIO', 'bairro'],
    ['TAXA_ENTREGA_ALTERADA', 'taxa'],
    ['TROCO_INSUFICIENTE', 'troco'],
    ['CUPOM_INVALIDO', 'cupom'],
  ] as const)('%s vai para o campo %s, e não para o topo', (codigo, campo) => {
    expect(errosDoPedido(erroApi(codigo, [], 422), enviados)).toEqual({
      linhas: {},
      [campo]: `Mensagem de ${codigo}.`,
      recarregar: false,
      tentarDeNovo: false,
    });
  });

  it('MODO_ENTREGA_DIFERENTE pede para reler a loja e não mostra a mensagem do servidor no topo (S6-14)', () => {
    expect(errosDoPedido(erroApi('MODO_ENTREGA_DIFERENTE'), enviados)).toEqual({
      linhas: {},
      modoEntrega: 'Mensagem de MODO_ENTREGA_DIFERENTE.',
      recarregar: true,
      tentarDeNovo: false,
    });
  });

  it('PIX_INDISPONIVEL vai para o pagamento e pede para recarregar (RF06, RF29)', () => {
    expect(errosDoPedido(erroApi('PIX_INDISPONIVEL', [], 422), enviados)).toEqual({
      linhas: {},
      pagamento: 'Mensagem de PIX_INDISPONIVEL.',
      recarregar: true,
      tentarDeNovo: false,
    });
  });

  it('CPF_PAGADOR_OBRIGATORIO põe a mensagem no campo do CPF e pede para reler a loja (S5-10)', () => {
    expect(errosDoPedido(erroApi('CPF_PAGADOR_OBRIGATORIO', [], 422), enviados)).toEqual({
      linhas: {},
      cpf: 'Mensagem de CPF_PAGADOR_OBRIGATORIO.',
      recarregar: true,
      tentarDeNovo: false,
    });
  });

  it('VALIDACAO com detalhe em pagamento.cpf também põe a mensagem no campo do CPF', () => {
    const erro = erroApi('VALIDACAO', [{ campo: 'pagamento.cpf', mensagem: 'Informe os 11 números do CPF.' }], 400);

    expect(errosDoPedido(erro, enviados)).toMatchObject({ cpf: 'Informe os 11 números do CPF.', recarregar: false });
  });

  it('PROVEDOR_PIX_INDISPONIVEL mostra a mensagem e oferece tentar de novo com a mesma chave (RNF10)', () => {
    expect(errosDoPedido(erroApi('PROVEDOR_PIX_INDISPONIVEL', [], 503), enviados)).toEqual({
      geral: 'Mensagem de PROVEDOR_PIX_INDISPONIVEL.',
      linhas: {},
      recarregar: false,
      tentarDeNovo: true,
    });
  });

  it('PEDIDO_MINIMO_NAO_ATINGIDO mostra a mensagem, sem tentar de novo', () => {
    expect(errosDoPedido(erroApi('PEDIDO_MINIMO_NAO_ATINGIDO', [], 422), enviados)).toEqual({
      geral: 'Mensagem de PEDIDO_MINIMO_NAO_ATINGIDO.',
      linhas: {},
      recarregar: false,
      tentarDeNovo: false,
    });
  });

  it.each([
    ['LIMITE_REQUISICOES', erroApi('LIMITE_REQUISICOES', [], 429), 'Mensagem de LIMITE_REQUISICOES.'],
    ['falha de rede', new TypeError('Failed to fetch'), 'Não foi possível concluir agora. Confira sua conexão e tente de novo.'],
    ['5xx', erroApi('ERRO_INTERNO', [], 500), 'Mensagem de ERRO_INTERNO.'],
    ['resposta fora do contrato', new ErroRespostaForaDoContrato(502, null), 'Não foi possível concluir agora. Confira sua conexão e tente de novo.'],
  ])('%s mantém tudo e oferece tentar de novo', (_caso, erro, geral) => {
    expect(errosDoPedido(erro, enviados)).toEqual({ geral, linhas: {}, recarregar: false, tentarDeNovo: true });
  });
});
