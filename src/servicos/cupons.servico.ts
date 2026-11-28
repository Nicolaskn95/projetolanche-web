import {
  type AlterarAtivoCupomEntrada,
  type Cupom,
  type ListaCupons,
  rotaAlterarAtivoCupom,
  rotaCriarCupom,
  rotaEditarCupom,
  rotaExcluirCupom,
  rotaListarCupons,
  type SalvarCupomEntrada,
} from '@/contratos';

import { alterarPeloId, chamarRotaComCorpo, chamarRotaSemCorpo } from './api/cliente-http';

/*
 * Cupons do painel (RF27): sempre os da loja da sessão, identificada pelo token de acesso;
 * nada aqui envia identificador de loja (RNF14). Chame por `useSessao().chamarAutenticado`.
 */

/** `GET /api/painel/cupons`: ativos e inativos, na ordem de cadastro, com `usosRealizados`. */
export function listarCupons(tokenAcesso: string): Promise<ListaCupons> {
  return chamarRotaComCorpo(rotaListarCupons, { tokenAcesso });
}

/** `POST /api/painel/cupons`: cadastra um cupom, que nasce ativo. */
export function criarCupom(tokenAcesso: string, corpo: SalvarCupomEntrada): Promise<Cupom> {
  return chamarRotaComCorpo(rotaCriarCupom, { tokenAcesso, corpo });
}

/** `PUT /api/painel/cupons/:cupomId`: edita os campos do cupom, sem tocar `ativo` nem os usos. */
export const editarCupom = alterarPeloId<Cupom, SalvarCupomEntrada>('cupomId', rotaEditarCupom);

/** `PATCH /api/painel/cupons/:cupomId/ativo`: ativa ou desativa o cupom. */
export const alterarAtivoCupom = alterarPeloId<Cupom, AlterarAtivoCupomEntrada>('cupomId', rotaAlterarAtivoCupom);

/** `DELETE /api/painel/cupons/:cupomId`: exclui o cupom; responde 204 sem corpo. */
export function excluirCupom(tokenAcesso: string, cupomId: string): Promise<void> {
  return chamarRotaSemCorpo(rotaExcluirCupom, { tokenAcesso, parametros: { cupomId } });
}
