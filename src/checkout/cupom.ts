/*
 * O cupom no checkout (RF18, seções 5.2 e 5.5), em funções puras. O desconto nunca é calculado
 * aqui: é o que `rotaValidarCupom` devolveu para o subtotal da época. O valor oficial é o do
 * servidor, na criação do pedido (RNF08).
 */
import { codigoCupomSchema, type CupomPedidoEntrada, telefoneSchema, type ValidarCupomEntrada } from '@/contratos';

/** O cupom que o servidor aceitou, com o subtotal estimado para o qual o desconto vale. */
export interface CupomAplicado {
  readonly codigo: string;
  readonly desconto: number;
  readonly subtotal: number;
}

export type EntradaValidada =
  | { readonly sucesso: true; readonly entrada: ValidarCupomEntrada }
  | { readonly sucesso: false; readonly mensagem: string };

/**
 * O que a validação leva: o código só se passar em `codigoCupomSchema` (senão a mensagem do
 * esquema, sem chamar a API) e o WhatsApp só se passar em `telefoneSchema` (senão `null`).
 */
export function entradaDaValidacao(texto: string, subtotal: number, whatsapp: string | null): EntradaValidada {
  const codigo = codigoCupomSchema.safeParse(texto);
  if (!codigo.success) {
    return { sucesso: false, mensagem: codigo.error.issues[0].message };
  }
  return {
    sucesso: true,
    entrada: { codigo: codigo.data, subtotal, whatsapp: telefoneSchema.safeParse(whatsapp).success ? whatsapp : null },
  };
}

/** Total estimado: subtotal − desconto + taxa (seção 5.2); sem taxa conhecida, sem taxa. */
export function totalEstimado({ subtotal, desconto, taxa }: { subtotal: number; desconto: number; taxa: number | null }): number {
  return subtotal - desconto + (taxa === null ? 0 : taxa);
}

/** O `cupom` do pedido: o código e o desconto que o cliente viu, ou `null` sem cupom. */
export function cupomDoPedido(aplicado: CupomAplicado | null): CupomPedidoEntrada | null {
  return aplicado === null ? null : { codigo: aplicado.codigo, descontoEsperado: aplicado.desconto };
}
