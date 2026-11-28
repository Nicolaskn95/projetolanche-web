import { type CupomValidado, rotaValidarCupom, type ValidarCupomEntrada } from '@/contratos';

import { chamarRotaComCorpo } from './api/cliente-http';

/*
 * Validação do cupom no checkout (RF18, RNF08): a loja vem só do slug da URL; nada de token de
 * sessão nem `tenantId` (RNF14). Não reserva uso: a reserva é na criação do pedido.
 */

/** `POST /api/publico/lojas/:slug/cupons/validacao`: o desconto do cupom para o subtotal informado. */
export function validarCupom(slug: string, corpo: ValidarCupomEntrada): Promise<CupomValidado> {
  return chamarRotaComCorpo(rotaValidarCupom, { parametros: { slug }, corpo });
}
