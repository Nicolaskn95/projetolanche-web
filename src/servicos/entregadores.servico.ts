import {
  type AlterarAtivoEntregadorEntrada,
  type ContarEntregasPorEntregadorEntrada,
  type ContagemEntregasPeriodo,
  type Entregador,
  type ListaEntregadores,
  rotaAlterarAtivoEntregador,
  rotaContarEntregasPorEntregador,
  rotaCriarEntregador,
  rotaEditarEntregador,
  rotaListarEntregadores,
  type SalvarEntregadorEntrada,
} from '@/contratos';

import { alterarPeloId, chamarRotaComCorpo } from './api/cliente-http';

/*
 * Entregadores do painel (RF28): sempre os da loja da sessão, identificada pelo token de acesso;
 * nada aqui envia identificador de loja (RNF14). Chame por `useSessao().chamarAutenticado`.
 */

/** `GET /api/painel/entregadores`: ativos e inativos, na ordem de cadastro. */
export function listarEntregadores(tokenAcesso: string): Promise<ListaEntregadores> {
  return chamarRotaComCorpo(rotaListarEntregadores, { tokenAcesso });
}

/** `POST /api/painel/entregadores`: cadastra um entregador, que nasce ativo. */
export function criarEntregador(tokenAcesso: string, corpo: SalvarEntregadorEntrada): Promise<Entregador> {
  return chamarRotaComCorpo(rotaCriarEntregador, { tokenAcesso, corpo });
}

/** `PATCH /api/painel/entregadores/:entregadorId/ativo`: ativa ou desativa o entregador. */
export const alterarAtivoEntregador = alterarPeloId<Entregador, AlterarAtivoEntregadorEntrada>(
  'entregadorId',
  rotaAlterarAtivoEntregador,
);

/** `PUT /api/painel/entregadores/:entregadorId`: edita nome e WhatsApp (E4-3 a); não há rota de excluir. */
export const editarEntregador = alterarPeloId<Entregador, SalvarEntregadorEntrada>(
  'entregadorId',
  rotaEditarEntregador,
);

/**
 * `GET /api/painel/entregadores/entregas`: quantas entregas cada entregador concluiu no período (RF28, E4-4 a).
 * A contagem é da API; o front só envia as datas `AAAA-MM-DD`.
 */
export function contarEntregasPorEntregador(
  tokenAcesso: string,
  periodo: ContarEntregasPorEntregadorEntrada,
): Promise<ContagemEntregasPeriodo> {
  const consulta = new URLSearchParams({ dataInicio: periodo.dataInicio, dataFim: periodo.dataFim });
  const caminho = `${rotaContarEntregasPorEntregador.caminho}?${consulta}` as `/api/${string}`;
  return chamarRotaComCorpo({ ...rotaContarEntregasPorEntregador, caminho }, { tokenAcesso });
}
