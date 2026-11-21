import {
  type ListaZonasEntrega,
  rotaAtualizarZonaEntrega,
  rotaCriarZonaEntrega,
  rotaExcluirZonaEntrega,
  rotaListarZonasEntrega,
  type SalvarZonaEntregaEntrada,
  type ZonaEntrega,
} from '@/contratos';

import { alterarPeloId, chamarRotaComCorpo, chamarRotaSemCorpo } from './api/cliente-http';

/*
 * Zonas de entrega do painel (RF11): sempre as da loja da sessão, identificada pelo token de
 * acesso; nada aqui envia identificador de loja (RNF14). Chame por
 * `useSessao().chamarAutenticado`.
 */

/** `GET /api/painel/zonas-entrega`: as zonas da loja, ordenadas por cidade e bairro. */
export function listarZonasEntrega(tokenAcesso: string): Promise<ListaZonasEntrega> {
  return chamarRotaComCorpo(rotaListarZonasEntrega, { tokenAcesso });
}

/** `POST /api/painel/zonas-entrega`: cadastra um bairro atendido com a sua taxa. */
export function criarZonaEntrega(tokenAcesso: string, corpo: SalvarZonaEntregaEntrada): Promise<ZonaEntrega> {
  return chamarRotaComCorpo(rotaCriarZonaEntrega, { tokenAcesso, corpo });
}

/** `PUT /api/painel/zonas-entrega/:zonaId`: substitui cidade, bairro e taxa da zona. */
export const atualizarZonaEntrega = alterarPeloId<ZonaEntrega, SalvarZonaEntregaEntrada>(
  'zonaId',
  rotaAtualizarZonaEntrega,
);

/** `DELETE /api/painel/zonas-entrega/:zonaId`: o bairro passa a ficar fora da área de entrega. */
export function excluirZonaEntrega(tokenAcesso: string, zonaId: string): Promise<void> {
  return chamarRotaSemCorpo(rotaExcluirZonaEntrega, { tokenAcesso, parametros: { zonaId } });
}
