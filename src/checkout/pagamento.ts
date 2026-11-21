/*
 * O pagamento no checkout (RF06, sem PIX na etapa 2): Dinheiro, com "troco para" opcional
 * (seção 5.3), ou Cartão na Entrega, os dois em toda loja (E2-8). O troco é digitado em reais e
 * enviado em centavos; se ele cobre o total, quem diz é o servidor (TROCO_INSUFICIENTE).
 */
import { pagamentoPedidoEntradaSchema, type FormaPagamento, type PagamentoPedidoEntrada } from '@/contratos';
import { reaisParaCentavos } from '@/utilitarios/dinheiro';
import { errosDaValidacao, type ErrosFormulario } from '@/utilitarios/erros-formulario';

export interface EstadoPagamento {
  readonly forma: FormaPagamento | null;
  /** "Troco para" como o campo mostra (já limpo por `limparTextoReais`); vazio é sem troco. */
  readonly trocoPara: string;
}

export const PAGAMENTO_INICIAL: EstadoPagamento = { forma: null, trocoPara: '' };

export type PagamentoValidado =
  | { readonly sucesso: true; readonly pagamento: PagamentoPedidoEntrada }
  | { readonly sucesso: false; readonly erros: ErrosFormulario };

const SEM_FORMA: PagamentoValidado = { sucesso: false, erros: { campos: { forma: 'Escolha a forma de pagamento.' } } };

/** O pagamento como o pedido o recebe, validado pelo contrato, ou o que falta por campo. */
export function pagamentoEscolhido(estado: EstadoPagamento): PagamentoValidado {
  if (estado.forma === null) {
    return SEM_FORMA;
  }
  const resultado = pagamentoPedidoEntradaSchema.safeParse(
    estado.forma === 'dinheiro'
      ? { forma: 'dinheiro', trocoPara: estado.trocoPara === '' ? null : reaisParaCentavos(estado.trocoPara) }
      : { forma: estado.forma },
  );
  return resultado.success
    ? { sucesso: true, pagamento: resultado.data }
    : { sucesso: false, erros: errosDaValidacao(resultado.error) };
}
