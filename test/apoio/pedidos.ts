import type { CriarPedidoEntrada, PedidoPublico } from '@/contratos';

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
};

/** Entrada de `rotaCriarPedido` válida pelo contrato. */
export const entradaPedido: CriarPedidoEntrada = {
  chaveIdempotencia: '3b241101-e2bb-4255-8caf-4136c566a962',
  cliente: { nome: 'Ana Souza', whatsapp: '11987654321' },
  itens: [{ produtoId: produtoRefrigerante.id, quantidade: 2, observacao: null, opcoes: [], precoUnitarioEsperado: produtoRefrigerante.preco }],
  entrega: { tipo: 'retirada' },
  pagamento: { forma: 'cartao_entrega' },
};
