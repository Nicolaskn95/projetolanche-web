'use client';

import type { ReactNode } from 'react';

import { ListaVazia } from './cardapio/secao-cardapio';
import { CarregarMais } from './clientes/carregar-mais';
import { TelaDoPainel } from './tela-do-painel';

/** Uma página (ou várias juntas) de uma lista por cursor: os itens no campo `K` e o cursor da próxima. */
type PaginaPorCursor<K extends string, I> = { readonly [C in K]: readonly I[] } & {
  readonly proximoCursor: string | null;
};

interface PropriedadesTelaListaPaginada<K extends string, I extends { readonly id: string }> {
  readonly titulo: string;
  readonly descricao: string;
  readonly textoCarregando: string;
  readonly tituloFalha: string;
  /** Nome acessível da lista. */
  readonly rotulo: string;
  readonly vazio: { readonly titulo: string; readonly texto: string };
  /** Classes de espaçamento entre os itens. */
  readonly espacamento: string;
  /** Campo da resposta que guarda os itens. */
  readonly campo: K;
  readonly buscar: (tokenAcesso: string, cursor?: string) => Promise<PaginaPorCursor<K, I>>;
  /** O `<li>` de um item; a chave é o `id` dele. */
  readonly renderizar: (item: I) => ReactNode;
}

/**
 * Tela de lista paginada por cursor, do painel e da administração: itens, lista vazia e "Carregar mais",
 * que acrescenta a página nova sem repetir.
 */
export function TelaListaPaginada<K extends string, I extends { readonly id: string }>({
  rotulo,
  vazio,
  espacamento,
  campo,
  buscar,
  renderizar,
  ...tela
}: PropriedadesTelaListaPaginada<K, I>) {
  type Pagina = PaginaPorCursor<K, I>;
  const juntar = (atual: Pagina, pagina: Pagina): Pagina =>
    ({ [campo]: [...atual[campo], ...pagina[campo]], proximoCursor: pagina.proximoCursor }) as Pagina;

  return (
    <TelaDoPainel {...tela} buscar={(token) => buscar(token)}>
      {(lista, acoes) => (
        <div className="flex flex-col gap-5">
          {lista[campo].length === 0 ? (
            <ListaVazia {...vazio} />
          ) : (
            <ul aria-label={rotulo} className={`flex flex-col ${espacamento}`}>
              {lista[campo].map((item) => (
                <li key={item.id} className="contents">
                  {renderizar(item)}
                </li>
              ))}
            </ul>
          )}
          <CarregarMais proximoCursor={lista.proximoCursor} acoes={acoes} buscarPagina={buscar} juntar={juntar} />
        </div>
      )}
    </TelaDoPainel>
  );
}

/** Cria a tela de uma lista paginada a partir das propriedades fixas dela. */
export function criarTelaListaPaginada<K extends string, I extends { readonly id: string }>(
  propriedades: PropriedadesTelaListaPaginada<K, I>,
) {
  return function TelaDaLista() {
    return <TelaListaPaginada {...propriedades} />;
  };
}
