import {
  type AtualizarGrupoOpcoesEntrada,
  type CardapioPainel,
  type Categoria,
  type CriarGrupoOpcoesEntrada,
  type DefinirCategoriaAtivaEntrada,
  type DefinirOpcaoEsgotadaEntrada,
  type DefinirProdutoEsgotadoEntrada,
  type GrupoOpcoes,
  type OrdenarEntrada,
  type Produto,
  rotaAtualizarCategoria,
  rotaAtualizarGrupoOpcoes,
  rotaAtualizarProduto,
  rotaCriarCategoria,
  rotaCriarGrupoOpcoes,
  rotaCriarProduto,
  rotaDefinirCategoriaAtiva,
  rotaDefinirOpcaoEsgotada,
  rotaDefinirProdutoEsgotado,
  rotaEnviarFotoProduto,
  rotaExcluirCategoria,
  rotaExcluirGrupoOpcoes,
  rotaExcluirProduto,
  rotaObterCardapioPainel,
  rotaOrdenarCategorias,
  rotaOrdenarProdutos,
  rotaRemoverFotoProduto,
  type SalvarCategoriaEntrada,
  type SalvarProdutoEntrada,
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

/** Rota que devolve no corpo um item do tipo `R`. */
type RotaComCorpo<R> = Parameters<typeof chamarRotaComCorpo<R>>[0];

/**
 * Função de serviço de uma rota que altera um item pelo identificador do caminho
 * (`:categoriaId`, `:produtoId`) e devolve o item já alterado.
 */
function alterarPeloId<R, E>(parametro: string, rota: RotaComCorpo<R>) {
  return (tokenAcesso: string, id: string, corpo: E): Promise<R> =>
    chamarRotaComCorpo(rota, { tokenAcesso, parametros: { [parametro]: id }, corpo });
}

function alterarCategoria<E>(rota: RotaComCorpo<Categoria>) {
  return alterarPeloId<Categoria, E>('categoriaId', rota);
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

/** `POST /api/painel/cardapio/grupos-opcoes`: cria o grupo com as opções, ainda fora de produto. */
export function criarGrupoOpcoes(tokenAcesso: string, corpo: CriarGrupoOpcoesEntrada): Promise<GrupoOpcoes> {
  return chamarRotaComCorpo(rotaCriarGrupoOpcoes, { tokenAcesso, corpo });
}

/**
 * `PUT /api/painel/cardapio/grupos-opcoes/:grupoId`: a lista `opcoes` substitui a atual, na
 * ordem enviada. Opção com `id` é mantida; sem `id` é criada; a que não vier é excluída.
 */
export function atualizarGrupoOpcoes(
  tokenAcesso: string,
  grupoId: string,
  corpo: AtualizarGrupoOpcoesEntrada,
): Promise<GrupoOpcoes> {
  return chamarRotaComCorpo(rotaAtualizarGrupoOpcoes, { tokenAcesso, parametros: { grupoId }, corpo });
}

/** `PATCH .../grupos-opcoes/:grupoId/opcoes/:opcaoId/esgotada`: devolve o grupo inteiro. */
export function definirOpcaoEsgotada(
  tokenAcesso: string,
  grupoId: string,
  opcaoId: string,
  corpo: DefinirOpcaoEsgotadaEntrada,
): Promise<GrupoOpcoes> {
  return chamarRotaComCorpo(rotaDefinirOpcaoEsgotada, { tokenAcesso, parametros: { grupoId, opcaoId }, corpo });
}

/** `DELETE /api/painel/cardapio/grupos-opcoes/:grupoId`: tira o grupo também dos produtos. */
export function excluirGrupoOpcoes(tokenAcesso: string, grupoId: string): Promise<void> {
  return chamarRotaSemCorpo(rotaExcluirGrupoOpcoes, { tokenAcesso, parametros: { grupoId } });
}

/** `POST /api/painel/cardapio/produtos`: cria o produto disponível, sem foto, no fim da categoria. */
export function criarProduto(tokenAcesso: string, corpo: SalvarProdutoEntrada): Promise<Produto> {
  return chamarRotaComCorpo(rotaCriarProduto, { tokenAcesso, corpo });
}

function alterarProduto<E>(rota: RotaComCorpo<Produto>) {
  return alterarPeloId<Produto, E>('produtoId', rota);
}

/**
 * `PUT /api/painel/cardapio/produtos/:produtoId`: substitui os dados; `gruposOpcoesIds` vale
 * na ordem enviada. Mudando de categoria, o produto vai para o fim da nova.
 */
export const atualizarProduto = alterarProduto<SalvarProdutoEntrada>(rotaAtualizarProduto);

/** `PATCH /api/painel/cardapio/produtos/:produtoId/esgotado`: esgota ou repõe o produto. */
export const definirProdutoEsgotado = alterarProduto<DefinirProdutoEsgotadoEntrada>(rotaDefinirProdutoEsgotado);

/** `DELETE /api/painel/cardapio/produtos/:produtoId`: exclui o produto e a foto dele. */
export function excluirProduto(tokenAcesso: string, produtoId: string): Promise<void> {
  return chamarRotaSemCorpo(rotaExcluirProduto, { tokenAcesso, parametros: { produtoId } });
}

/** `PUT .../ordenacao/categorias/:categoriaId/produtos`: `ids` traz todos os produtos da categoria. */
export function ordenarProdutos(tokenAcesso: string, categoriaId: string, corpo: OrdenarEntrada): Promise<void> {
  return chamarRotaSemCorpo(rotaOrdenarProdutos, { tokenAcesso, parametros: { categoriaId }, corpo });
}

/**
 * `PUT /api/painel/cardapio/produtos/:produtoId/foto`: envia ou troca a foto do produto já
 * criado. O arquivo já vai comprimido (`comprimirImagem`), no campo definido pelo contrato.
 */
export function enviarFotoProduto(tokenAcesso: string, produtoId: string, foto: Blob): Promise<Produto> {
  return chamarRotaComCorpo(rotaEnviarFotoProduto, {
    tokenAcesso,
    parametros: { produtoId },
    arquivo: { campo: rotaEnviarFotoProduto.entrada.arquivo.campo, conteudo: foto },
  });
}

/** `DELETE /api/painel/cardapio/produtos/:produtoId/foto`: tira a foto. Responde 204, mesmo sem foto. */
export function removerFotoProduto(tokenAcesso: string, produtoId: string): Promise<void> {
  return chamarRotaSemCorpo(rotaRemoverFotoProduto, { tokenAcesso, parametros: { produtoId } });
}
