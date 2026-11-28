import {
  type AlterarAtivoPlanoEntrada,
  type ListaPlanos,
  type Plano,
  rotaAlterarAtivoPlano,
  rotaCriarPlano,
  rotaEditarPlano,
  rotaListarPlanos,
  type SalvarPlanoEntrada,
} from '@/contratos';

import { alterarPeloId, chamarRotaComCorpo } from './api/cliente-http';

/*
 * Planos do Super Admin (RF31). Chame por `useSessao().chamarAutenticado`; os planos são da
 * plataforma e nada aqui envia identificador de loja.
 */

/** `GET /api/admin/planos`: ativos e inativos, na ordem de cadastro. */
export function listarPlanos(tokenAcesso: string): Promise<ListaPlanos> {
  return chamarRotaComCorpo(rotaListarPlanos, { tokenAcesso });
}

/** `POST /api/admin/planos`: cria um plano, que nasce ativo. */
export function criarPlano(tokenAcesso: string, corpo: SalvarPlanoEntrada): Promise<Plano> {
  return chamarRotaComCorpo(rotaCriarPlano, { tokenAcesso, corpo });
}

/** `PUT /api/admin/planos/:planoId`: troca nome e valor, sem tocar `ativo`. */
export const editarPlano = alterarPeloId<Plano, SalvarPlanoEntrada>('planoId', rotaEditarPlano);

/** `PATCH /api/admin/planos/:planoId/ativo`: ativa ou desativa o plano. */
export const alterarAtivoPlano = alterarPeloId<Plano, AlterarAtivoPlanoEntrada>('planoId', rotaAlterarAtivoPlano);
