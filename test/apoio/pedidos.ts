import type { CriarPedidoEntrada, LojaPainel, PedidoPainel, PedidoPublico } from '@/contratos';

import { lojaRecemCriada } from './lojas';
import { produtoRefrigerante } from './cardapio-publico';

/** Token de acompanhamento no formato do contrato (43 caracteres base64url). */
export const TOKEN_ACOMPANHAMENTO = 'Zx9_aB3-cD4eF5gH6iJ7kL8mN9oP0qR1sT2uV3wX4yZ';

/** Pedido criado, no formato de `pedidoPublicoSchema`: dois refrigerantes na Retirada. */
export const pedidoCriado: PedidoPublico = {
  numero: 12,
  status: 'novo',
  tipo: 'retirada',
  tokenAcompanhamento: TOKEN_ACOMPANHAMENTO,
  itens: [
    {
      produtoId: produtoRefrigerante.id,
      nome: produtoRefrigerante.nome,
      precoUnitario: produtoRefrigerante.preco,
      quantidade: 2,
      observacao: null,
      opcoes: [],
      total: produtoRefrigerante.preco * 2,
    },
  ],
  total: produtoRefrigerante.preco * 2,
  motivoCancelamento: null,
  previsaoEm: null,
  podeCancelar: true,
  pix: null,
};

/** Entrada de `rotaCriarPedido` válida pelo contrato. */
export const entradaPedido: CriarPedidoEntrada = {
  chaveIdempotencia: '3b241101-e2bb-4255-8caf-4136c566a962',
  cliente: { nome: 'Ana Souza', whatsapp: '11987654321' },
  itens: [{ produtoId: produtoRefrigerante.id, quantidade: 2, observacao: null, opcoes: [], precoUnitarioEsperado: produtoRefrigerante.preco }],
  entrega: { tipo: 'retirada' },
  pagamento: { forma: 'cartao_entrega' },
};

/** Ações de um pedido `novo` no Kanban: confirmar ou recusar, nunca cancelar (E2-4). */
const ACOES_NOVO = { proximoStatus: 'confirmado', podeRecusar: true, podeCancelar: false } as const;

/**
 * Pedido `novo` no formato de `pedidoPainelSchema`: Retirada, Cartão na entrega, um X-Burger com
 * opção e observação.
 */
export const pedidoPainelNovo: PedidoPainel = {
  id: '65f1a2b3c4d5e6f708193c01',
  numero: 12,
  status: 'novo',
  tipo: 'retirada',
  criadoEm: '2026-11-21T21:00:00.000Z',
  cliente: { nome: 'Ana Souza', whatsapp: '11987654321' },
  itens: [
    {
      produtoId: '65f1a2b3c4d5e6f708192b01',
      nome: 'X-Burger',
      precoUnitario: 2500,
      quantidade: 2,
      observacao: 'Sem picles',
      opcoes: [
        {
          grupoId: '65f1a2b3c4d5e6f708192c01',
          nomeGrupo: 'Adicionais',
          opcaoId: '65f1a2b3c4d5e6f708192d01',
          nome: 'Bacon',
          precoAdicional: 400,
        },
      ],
      total: 5800,
    },
  ],
  endereco: null,
  total: 5800,
  pagamento: { forma: 'cartao_entrega', trocoPara: null, troco: null, pix: null },
  acoes: ACOES_NOVO,
  entregador: null,
  origemCancelamento: null,
  canceladoEm: null,
  prazoAceite: null,
};

/** Pedido `em_preparo` no Delivery, em Dinheiro com troco para R$ 100,00. */
export const pedidoPainelEmPreparo: PedidoPainel = {
  ...pedidoPainelNovo,
  id: '65f1a2b3c4d5e6f708193c02',
  numero: 13,
  status: 'em_preparo',
  tipo: 'delivery',
  cliente: { nome: 'Bruno Lima', whatsapp: '1134567890' },
  itens: [{ ...pedidoPainelNovo.itens[0], quantidade: 1, observacao: null, opcoes: [], total: 2500 }],
  endereco: {
    cep: '01310100',
    logradouro: 'Avenida Paulista',
    numero: '1000',
    complemento: 'Apto 12',
    pontoReferencia: 'Perto do metrô',
    bairro: 'Bela Vista',
    cidade: 'São Paulo',
    uf: 'SP',
  },
  total: 3000,
  pagamento: { forma: 'dinheiro', trocoPara: 10000, troco: 7000, pix: null },
  acoes: { proximoStatus: 'saiu_para_entrega', podeRecusar: false, podeCancelar: true },
};

/** Pedido `concluido` do dia, em Dinheiro sem troco; sem ações. */
export const pedidoPainelConcluido: PedidoPainel = {
  ...pedidoPainelNovo,
  id: '65f1a2b3c4d5e6f708193c03',
  numero: 9,
  status: 'concluido',
  cliente: { nome: 'Carla Dias', whatsapp: '11912345678' },
  itens: [{ ...pedidoPainelNovo.itens[0], observacao: null }],
  pagamento: { forma: 'dinheiro', trocoPara: null, troco: null, pix: null },
  acoes: { proximoStatus: null, podeRecusar: false, podeCancelar: false },
};

/** Pedido `novo` pago por PIX Online (confirmado pelo Mercado Pago): chega pelo `pedido:recebido` (seção 5.4). */
export const pedidoPainelPixPago: PedidoPainel = {
  ...pedidoPainelNovo,
  id: '65f1a2b3c4d5e6f708193c04',
  numero: 21,
  cliente: { nome: 'Eva Prado', whatsapp: '11955554444' },
  pagamento: { forma: 'pix', trocoPara: null, troco: null, pix: { provedor: 'mercado_pago', situacao: 'aprovado' } },
};

/** Pedido PIX `recusado` ou `cancelado` com o estorno na situação dada (RF26, E3-5 (b)). */
export function pedidoPainelComEstorno(
  situacao: 'estorno_pendente' | 'estornado' | 'estorno_falhou',
  status: 'recusado' | 'cancelado' = 'recusado',
): PedidoPainel {
  return {
    ...pedidoPainelPixPago,
    status,
    pagamento: { ...pedidoPainelPixPago.pagamento, pix: { provedor: 'mercado_pago', situacao } },
    acoes: { proximoStatus: null, podeRecusar: false, podeCancelar: false },
  };
}

/** Pedido `novo` com o prazo de aceite (RF37) gravado `decorridoMs` antes de `agora`, de `minutos` de prazo. */
export function pedidoPainelComPrazo(agora: number, minutos: number, decorridoMs: number, base: PedidoPainel = pedidoPainelNovo): PedidoPainel {
  const inicio = agora - decorridoMs;
  return {
    ...base,
    prazoAceite: {
      minutos,
      inicioEm: new Date(inicio).toISOString(),
      limiteEm: new Date(inicio + minutos * 60_000).toISOString(),
    },
  };
}

/** Pedido `cancelado` por falta de resposta da loja (RF37), às 15:30 no fuso da loja. */
export const pedidoPainelCanceladoAutomaticamente: PedidoPainel = {
  ...pedidoPainelNovo,
  id: '65f1a2b3c4d5e6f708193c30',
  numero: 40,
  status: 'cancelado',
  cliente: { nome: 'Fábio Reis', whatsapp: '11933332222' },
  total: 4200,
  pagamento: { forma: 'dinheiro', trocoPara: null, troco: null, pix: null },
  acoes: { proximoStatus: null, podeRecusar: false, podeCancelar: false },
  origemCancelamento: 'falta_resposta',
  canceladoEm: '2026-12-06T18:30:00.000Z',
};

/**
 * As respostas que o Kanban pede logo depois de abrir, na ordem: estornos de hoje, cancelados
 * automaticamente de hoje e a loja (com as faixas do Novo).
 */
export function respostasAuxiliaresDoKanban(
  estornos: readonly PedidoPainel[] = [],
  cancelados: readonly PedidoPainel[] = [],
  loja: LojaPainel = lojaRecemCriada,
): [[200, unknown], [200, unknown], [200, unknown]] {
  return [[200, { pedidos: estornos }], [200, { pedidos: cancelados }], [200, loja]];
}
