import {
  type AlterarBloqueioLojaEntrada,
  type CriarContaLojistaEntrada,
  type ListaLojasAdmin,
  type LojaAdmin,
  rotaAlterarBloqueioLoja,
  rotaCriarContaLojista,
  rotaListarLojasAdmin,
} from '@/contratos';

import { alterarPeloId, chamarRotaComCorpo } from './api/cliente-http';
import { chamarRotaPaginada } from './api/com-cursor';

/*
 * Lojas na visão do Super Admin (RF14, RF15). Chame por `useSessao().chamarAutenticado`; a lista é da
 * plataforma e nada aqui envia identificador de loja.
 */

/** `GET /api/admin/lojas`: uma página de lojas, da criada mais recentemente para a mais antiga. */
export function listarLojasAdmin(tokenAcesso: string, cursor?: string): Promise<ListaLojasAdmin> {
  return chamarRotaPaginada(rotaListarLojasAdmin, tokenAcesso, cursor);
}

/** `PATCH /api/admin/lojas/:lojaId/bloqueio`: bloqueia ou desbloqueia a loja (RF14) e devolve a loja com a situação já reavaliada. */
export const alterarBloqueioLoja = alterarPeloId<LojaAdmin, AlterarBloqueioLojaEntrada>(
  'lojaId',
  rotaAlterarBloqueioLoja,
);

/** `POST /api/admin/lojas`: cria a conta do lojista (RF14); a senha ele define pelo link enviado por e-mail. */
export function criarContaLojista(tokenAcesso: string, corpo: CriarContaLojistaEntrada): Promise<LojaAdmin> {
  return chamarRotaComCorpo(rotaCriarContaLojista, { tokenAcesso, corpo });
}
