/*
 * O envio do pedido no checkout (RF03 a RF06, RF20, RF25, seção 5.6), em funções puras: o que
 * vai na entrada da rota, se "Finalizar" pode ser usado e o que a tela faz com cada recusa.
 */
import type { LinhaCarrinho } from '@/carrinho/carrinho';
import type {
  ClientePedidoEntrada,
  CodigoErro,
  EntregaPedidoEntrada,
  ItemPedidoEntrada,
  LojaPublica,
  TipoEntrega,
} from '@/contratos';
import { ehFalhaDeConexao, ErroApi } from '@/servicos/api/erro-api';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';

/** As linhas do carrinho como itens do pedido. O preço vai só para o servidor conferir (RNF08). */
export function itensDoPedido(linhas: readonly LinhaCarrinho[]): ItemPedidoEntrada[] {
  return linhas.map((linha) => ({
    produtoId: linha.produtoId,
    quantidade: linha.quantidade,
    observacao: linha.observacao.trim() === '' ? null : linha.observacao,
    opcoes: Object.entries(linha.escolhas).flatMap(([grupoId, opcoes]) => opcoes.map((opcaoId) => ({ grupoId, opcaoId }))),
    precoUnitarioEsperado: linha.precoUnitario,
  }));
}

/** Por que "Finalizar" está desabilitado. */
export type MotivoBloqueio =
  | { readonly tipo: 'loja' }
  | { readonly tipo: 'minimo'; readonly falta: number; readonly minimo: number }
  | { readonly tipo: 'etapas' }
  | { readonly tipo: 'cupom' };

/** Os passos já concluídos que o pedido leva. */
export interface DadosConcluidos {
  readonly cliente: ClientePedidoEntrada;
  readonly entrega: EntregaPedidoEntrada;
}

export type SituacaoEnvio =
  | { readonly pode: true; readonly dados: DadosConcluidos }
  | { readonly pode: false; readonly motivo: MotivoBloqueio };

interface EntradaSituacao {
  readonly loja: Pick<LojaPublica, 'recebendoPedidos' | 'pedidoMinimo'>;
  /** O tipo de entrega marcado agora, concluído ou não. */
  readonly tipo: TipoEntrega | null;
  readonly subtotal: number;
  readonly cliente: ClientePedidoEntrada | null;
  readonly entrega: EntregaPedidoEntrada | null;
  /** O cupom está sendo validado de novo (RF18): o desconto mostrado ainda não é o do subtotal atual. */
  readonly cupomConferindo?: boolean;
}

/**
 * Se o pedido pode ser enviado, na ordem em que o motivo aparece: a loja recebendo pedidos
 * (RF20), o mínimo só no Delivery (RF25, E2-5), os passos concluídos (RF04, RF05) e o cupom
 * conferido (RF18). O mínimo olha o subtotal antes do desconto (seção 5.2).
 */
export function situacaoDoEnvio({ loja, tipo, subtotal, cliente, entrega, cupomConferindo }: EntradaSituacao): SituacaoEnvio {
  if (!loja.recebendoPedidos) {
    return { pode: false, motivo: { tipo: 'loja' } };
  }
  if (tipo === 'delivery' && subtotal < loja.pedidoMinimo) {
    return { pode: false, motivo: { tipo: 'minimo', falta: loja.pedidoMinimo - subtotal, minimo: loja.pedidoMinimo } };
  }
  if (cliente === null || entrega === null) {
    return { pode: false, motivo: { tipo: 'etapas' } };
  }
  if (cupomConferindo) {
    return { pode: false, motivo: { tipo: 'cupom' } };
  }
  return { pode: true, dados: { cliente, entrega } };
}

/** O que a tela mostra e faz depois de uma recusa (seção 3.8 do front-end). */
export interface ErrosPedido {
  /** Mensagem junto do botão "Finalizar". */
  readonly geral?: string;
  /** Mensagem de cada linha do carrinho, pelo `idLinha`. */
  readonly linhas: Readonly<Record<string, string>>;
  readonly bairro?: string;
  readonly troco?: string;
  /** A taxa de entrega mudou desde que o cliente a viu (TAXA_ENTREGA_ALTERADA, p23): fica junto do total. */
  readonly taxa?: string;
  /** A loja trocou o modo de calcular a entrega (MODO_ENTREGA_DIFERENTE, S6-14): a tela usa o aviso próprio. */
  readonly modoEntrega?: string;
  /** O cupom não vale mais ou o desconto mudou (CUPOM_INVALIDO): a mensagem fica no campo do cupom. */
  readonly cupom?: string;
  /** O PIX foi recusado (PIX_INDISPONIVEL): a mensagem fica junto das formas de pagamento. */
  readonly pagamento?: string;
  /** O servidor recusou o CPF do pagador (CPF_PAGADOR_OBRIGATORIO, `pagamento.cpf`): a mensagem fica no campo do CPF. */
  readonly cpf?: string;
  /** Os dados da loja e do cardápio mudaram: relê do servidor. */
  readonly recarregar: boolean;
  /** Nada foi decidido sobre o pedido: enviar de novo, com a mesma chave, é seguro (RNF10). */
  readonly tentarDeNovo: boolean;
}

export const SEM_ERROS_PEDIDO: ErrosPedido = { linhas: {}, recarregar: false, tentarDeNovo: false };

/** Códigos cuja mensagem fica num campo do checkout, e não junto do botão. */
const CAMPO_DO_CODIGO: Partial<Record<CodigoErro, 'bairro' | 'taxa' | 'modoEntrega' | 'troco' | 'pagamento' | 'cupom' | 'cpf'>> = {
  BAIRRO_NAO_ATENDIDO: 'bairro',
  ENDERECO_FORA_DO_RAIO: 'bairro',
  MODO_ENTREGA_DIFERENTE: 'modoEntrega',
  TAXA_ENTREGA_ALTERADA: 'taxa',
  CPF_PAGADOR_OBRIGATORIO: 'cpf',
  CUPOM_INVALIDO: 'cupom',
  PIX_INDISPONIVEL: 'pagamento',
  TROCO_INSUFICIENTE: 'troco',
};

const CODIGOS_RECARREGAR: ReadonlySet<CodigoErro> = new Set([
  'CARRINHO_DESATUALIZADO',
  'CPF_PAGADOR_OBRIGATORIO',
  'LOJA_INDISPONIVEL',
  'MODO_ENTREGA_DIFERENTE',
  'PIX_INDISPONIVEL',
]);

/** O detalhe de uma recusa que pertence ao campo do CPF. */
const CAMPO_DO_CPF = 'pagamento.cpf';

const CAMPO_DE_LINHA = /^itens\.(\d+)$/u;

/** `itens.<i>` é a linha de índice `i` da lista enviada. */
function mensagensDasLinhas(erro: ErroApi, idsEnviados: readonly string[]): Record<string, string> {
  const linhas: Record<string, string> = {};
  for (const { campo, mensagem } of erro.detalhes) {
    const idLinha = idsEnviados[Number(CAMPO_DE_LINHA.exec(campo)?.[1])];
    if (idLinha !== undefined) {
      linhas[idLinha] = mensagem;
    }
  }
  return linhas;
}

/**
 * A recusa do pedido, decidida pelo `codigo`. Sem resposta da API, 5xx ou limite de requisições,
 * nada muda e o cliente pode tentar de novo.
 */
export function errosDoPedido(erro: unknown, idsEnviados: readonly string[]): ErrosPedido {
  if (!(erro instanceof ErroApi) || erro.codigo === 'LIMITE_REQUISICOES' || ehFalhaDeConexao(erro)) {
    return { ...SEM_ERROS_PEDIDO, geral: mensagemDoErro(erro), tentarDeNovo: true };
  }
  const campo = CAMPO_DO_CODIGO[erro.codigo];
  const cpf = erro.detalhes.find((detalhe) => detalhe.campo === CAMPO_DO_CPF)?.mensagem;
  return {
    ...SEM_ERROS_PEDIDO,
    ...(cpf === undefined ? {} : { cpf }),
    ...(campo === undefined ? { geral: erro.mensagem } : { [campo]: erro.mensagem }),
    linhas: mensagensDasLinhas(erro, idsEnviados),
    recarregar: CODIGOS_RECARREGAR.has(erro.codigo),
  };
}
