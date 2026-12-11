/*
 * O pagamento no checkout (RF06, sem PIX na etapa 2): Dinheiro, com "troco para" opcional
 * (seção 5.3), ou Cartão na Entrega, os dois em toda loja (E2-8). O troco é digitado em reais e
 * enviado em centavos; se ele cobre o total, quem diz é o servidor (TROCO_INSUFICIENTE).
 */
import { pagamentoPedidoEntradaSchema, type FormaPagamento, type PagamentoPedidoEntrada } from '@/contratos';
import { reaisParaCentavos } from '@/utilitarios/dinheiro';
import { somenteDigitos } from '@/utilitarios/formatar-contato';
import { errosDaValidacao, type ErrosFormulario } from '@/utilitarios/erros-formulario';

export interface EstadoPagamento {
  readonly forma: FormaPagamento | null;
  /** "Troco para" como o campo mostra (texto de reais, ex. `12,34`); vazio é sem troco. */
  readonly trocoPara: string;
  /** CPF como o campo mostra (`000.000.000-00`). Só existe em memória: nunca é guardado (R5-5, RNF09). */
  readonly cpf: string;
}

export const PAGAMENTO_INICIAL: EstadoPagamento = { forma: null, trocoPara: '', cpf: '' };

export type PagamentoValidado =
  | { readonly sucesso: true; readonly pagamento: PagamentoPedidoEntrada }
  | { readonly sucesso: false; readonly erros: ErrosFormulario };

const SEM_FORMA: PagamentoValidado = { sucesso: false, erros: { campos: { forma: 'Escolha a forma de pagamento.' } } };

/** A forma sem o que ela não leva: o CPF só vai no PIX da loja que o exige (`pixExigeCpf`). */
function entradaDoPagamento(estado: EstadoPagamento, pixExigeCpf: boolean) {
  if (estado.forma === 'dinheiro') {
    return { forma: 'dinheiro', trocoPara: estado.trocoPara === '' ? null : reaisParaCentavos(estado.trocoPara) };
  }
  return estado.forma === 'pix' && pixExigeCpf ? { forma: 'pix', cpf: somenteDigitos(estado.cpf) } : { forma: estado.forma };
}

/** O pagamento como o pedido o recebe, validado pelo contrato, ou o que falta por campo. */
export function pagamentoEscolhido(estado: EstadoPagamento, pixExigeCpf = false): PagamentoValidado {
  if (estado.forma === null) {
    return SEM_FORMA;
  }
  const resultado = pagamentoPedidoEntradaSchema.safeParse(entradaDoPagamento(estado, pixExigeCpf));
  return resultado.success
    ? { sucesso: true, pagamento: resultado.data }
    : { sucesso: false, erros: errosDaValidacao(resultado.error) };
}
