import {
  type AssinaturaLoja,
  type InicioAssinatura,
  type ListaPlanosDisponiveis,
  rotaIniciarAssinatura,
  rotaListarPlanosAssinatura,
  rotaObterAssinatura,
} from "@/contratos";

import { chamarRotaComCorpo } from "./api/cliente-http";

/*
 * Assinatura da loja no painel (RF15, RF32). Chame por `useSessao().chamarAutenticado`; a loja
 * vem do token e nada aqui envia identificador de loja.
 */

/** `GET /api/painel/assinatura`: situação da loja e da assinatura, fim do teste, plano e próxima cobrança. */
export function obterAssinatura(tokenAcesso: string): Promise<AssinaturaLoja> {
  return chamarRotaComCorpo(rotaObterAssinatura, { tokenAcesso });
}

/** `GET /api/painel/assinatura/planos`: planos ativos, na ordem de cadastro. */
export function listarPlanosAssinatura(
  tokenAcesso: string,
): Promise<ListaPlanosDisponiveis> {
  return chamarRotaComCorpo(rotaListarPlanosAssinatura, { tokenAcesso });
}

/** `POST /api/painel/assinatura`: assina o plano e devolve a página do Mercado Pago para autorizar a cobrança. */
export function iniciarAssinatura(tokenAcesso: string, planoId: string): Promise<InicioAssinatura> {
  return chamarRotaComCorpo(rotaIniciarAssinatura, { tokenAcesso, corpo: { planoId } });
}
