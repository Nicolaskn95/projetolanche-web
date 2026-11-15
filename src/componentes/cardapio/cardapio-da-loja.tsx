import type { CardapioPublico, CategoriaPublica } from '@/contratos';

import { CabecalhoLoja } from './cabecalho-loja';
import { CartaoProduto } from './cartao-produto';

/** Âncora da seção de cada categoria, alvo dos atalhos do topo. */
function ancoraCategoria(categoria: CategoriaPublica): string {
  return `categoria-${categoria.id}`;
}

/**
 * O cardápio público de uma loja (RF01), pensado para o celular (RNF06): cabeçalho na cor da
 * loja, atalhos para as categorias e os produtos de cada uma, na ordem que a API devolve.
 */
export function CardapioDaLoja({ cardapio }: { readonly cardapio: CardapioPublico }) {
  const { loja, categorias } = cardapio;
  return (
    <>
      <CabecalhoLoja loja={loja} />
      {categorias.length > 0 && <AtalhosCategorias categorias={categorias} />}
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 pt-6 pb-16">
        {!loja.aberta && (
          <p
            role="status"
            className="rounded-2xl border border-borda bg-superficie px-4 py-3 text-sm leading-relaxed"
          >
            <strong className="font-semibold">A loja está fechada agora.</strong> Você pode ver o
            cardápio, mas ela não está recebendo pedidos.
          </p>
        )}
        {categorias.length > 0 ? (
          categorias.map((categoria, indice) => (
            <SecaoCategoria key={categoria.id} categoria={categoria} naPrimeiraDobra={indice === 0} />
          ))
        ) : (
          <CardapioVazio />
        )}
      </main>
    </>
  );
}

/** Faixa fixa no topo com um atalho por categoria; rola de lado quando não cabe. */
function AtalhosCategorias({ categorias }: { readonly categorias: readonly CategoriaPublica[] }) {
  return (
    <nav
      aria-label="Categorias"
      className="sticky top-0 z-10 border-b border-borda bg-fundo/95 backdrop-blur-sm"
    >
      <ul className="mx-auto flex w-full max-w-xl gap-2 overflow-x-auto px-4 py-3">
        {categorias.map((categoria) => (
          <li key={categoria.id} className="shrink-0">
            <a
              href={`#${ancoraCategoria(categoria)}`}
              className="block rounded-full border border-borda bg-superficie px-4 py-2 text-sm font-semibold whitespace-nowrap hover:border-texto-suave focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto active:bg-borda"
            >
              {categoria.nome}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

interface PropriedadesSecaoCategoria {
  readonly categoria: CategoriaPublica;
  readonly naPrimeiraDobra: boolean;
}

function SecaoCategoria({ categoria, naPrimeiraDobra }: PropriedadesSecaoCategoria) {
  const ancora = ancoraCategoria(categoria);
  return (
    <section id={ancora} aria-labelledby={`titulo-${ancora}`} className="flex scroll-mt-20 flex-col gap-3">
      <h2 id={`titulo-${ancora}`} className="font-titulo text-2xl font-extrabold tracking-tight">
        {categoria.nome}
      </h2>
      <ul className="flex flex-col gap-3">
        {categoria.produtos.map((produto) => (
          <li key={produto.id}>
            <CartaoProduto produto={produto} naPrimeiraDobra={naPrimeiraDobra} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function CardapioVazio() {
  return (
    <section className="flex flex-col gap-2 rounded-2xl border border-dashed border-borda px-6 py-12 text-center">
      <h2 className="font-titulo text-xl font-bold">O cardápio ainda está vazio</h2>
      <p className="text-texto-suave">Esta loja ainda não publicou nenhum produto. Volte mais tarde.</p>
    </section>
  );
}
