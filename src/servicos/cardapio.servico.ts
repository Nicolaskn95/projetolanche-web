import {
  type CardapioPainel,
  type Categoria,
  type DefinirCategoriaAtivaEntrada,
  type OrdenarEntrada,
  rotaAtualizarCategoria,
  rotaCriarCategoria,
  rotaDefinirCategoriaAtiva,
  rotaExcluirCategoria,
  rotaObterCardapioPainel,
  rotaOrdenarCategorias,
  type SalvarCategoriaEntrada,
} from '@/contratos';

import { chamarRotaComCorpo, chamarRotaSemCorpo } from './api/cliente-http';

/*
 * Rotas do cardápio do painel (RF08): o cardápio é sempre o da loja da sessão, identificada
 * pelo token de acesso; nada aqui envia identificador de loja (RNF14). Chame por
 * `useSessao().chamarAutenticado`.
 */

/** `GET /api/painel/cardapio`: categorias, produtos e grupos de opções da loja. */
export function obterCardapioPainel(tokenAcesso: string): Promise<CardapioPainel> {
  return chamarRotaComCorpo(rotaObterCardapioPainel, { tokenAcesso });
}

/** `POST /api/painel/cardapio/categorias`: cria a categoria, ativa e no fim da lista. */
export function criarCategoria(tokenAcesso: string, corpo: SalvarCategoriaEntrada): Promise<Categoria> {
  return chamarRotaComCorpo(rotaCriarCategoria, { tokenAcesso, corpo });
}

/** Rota que altera uma categoria pelo identificador e devolve a categoria já alterada. */
type RotaAlterarCategoria = Parameters<typeof chamarRotaComCorpo<Categoria>>[0];

/** Função de serviço de uma rota sobre `/api/painel/cardapio/categorias/:categoriaId`. */
function alterarCategoria<E>(rota: RotaAlterarCategoria) {
  return (tokenAcesso: string, categoriaId: string, corpo: E): Promise<Categoria> =>
    chamarRotaComCorpo(rota, { tokenAcesso, parametros: { categoriaId }, corpo });
}

/** `PUT /api/painel/cardapio/categorias/:categoriaId`: troca o nome da categoria. */
export const atualizarCategoria = alterarCategoria<SalvarCategoriaEntrada>(rotaAtualizarCategoria);

/** `PATCH /api/painel/cardapio/categorias/:categoriaId/ativa`: pausa ou retoma a categoria. */
export const definirCategoriaAtiva =
  alterarCategoria<DefinirCategoriaAtivaEntrada>(rotaDefinirCategoriaAtiva);

/** `DELETE /api/painel/cardapio/categorias/:categoriaId`: recusada se a categoria tem produtos. */
export function excluirCategoria(tokenAcesso: string, categoriaId: string): Promise<void> {
  return chamarRotaSemCorpo(rotaExcluirCategoria, { tokenAcesso, parametros: { categoriaId } });
}

/** `PUT /api/painel/cardapio/ordenacao/categorias`: `ids` traz todas as categorias, na nova ordem. */
export function ordenarCategorias(tokenAcesso: string, corpo: OrdenarEntrada): Promise<void> {
  return chamarRotaSemCorpo(rotaOrdenarCategorias, { tokenAcesso, corpo });
}
