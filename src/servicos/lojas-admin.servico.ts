import {
  type AlterarBloqueioLojaEntrada,
  type ListaLojasAdmin,
  type LojaAdmin,
  rotaAlterarBloqueioLoja,
  rotaListarLojasAdmin,
} from '@/contratos';

import { alterarPeloId } from './api/cliente-http';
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
