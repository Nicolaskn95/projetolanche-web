import { AgentMain, AgentSkip } from '@affordances/md/react';

import type { CardapioPublico, CategoriaPublica } from '@/contratos';
import { CaixaMensagem } from '@/componentes/base/caixa-mensagem';
import { classePadraoFundo } from '@/tema/padroes-fundo';
import { juntarClasses } from '@/utilitarios/juntar-classes';

import { AvisoLojaIndisponivel, type DisponibilidadeLoja } from './aviso-loja-indisponivel';
import { CabecalhoLoja } from './cabecalho-loja';
import { CarrinhoDaLoja } from './carrinho-da-loja';
import { CartaoProduto } from './cartao-produto';
import { RegrasDaLoja } from './regras-da-loja';

/** Âncora da seção de cada categoria, alvo dos atalhos do topo. */
function ancoraCategoria(categoria: CategoriaPublica): string {
  return `categoria-${categoria.id}`;
}

/**
 * O cardápio público de uma loja (RF01), pensado para o celular (RNF06): cabeçalho na cor da
 * loja, atalhos para as categorias e os produtos de cada uma, na ordem que a API devolve, e o
 * carrinho da loja no pé da tela (RF03). Em markdown, para agentes de IA, vão só o cabeçalho e o
 * conteúdo; atalhos e carrinho ficam de fora (contratos/decisoes/affordances-md.md).
 */
export function CardapioDaLoja({ cardapio }: { readonly cardapio: CardapioPublico }) {
  const { loja, categorias } = cardapio;
  return (
    <div className={juntarClasses('flex flex-1 flex-col', classePadraoFundo(loja.padraoFundo))}>
      <AgentMain>
        <CabecalhoLoja loja={loja} />
      </AgentMain>
      {categorias.length > 0 && (
        <AtalhosCategorias categorias={categorias} abaixoDoCabecalhoFixo={loja.estiloCabecalho === 'compacto'} />
      )}
      <AgentMain>
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 pt-6 pb-16">
          <AvisoLojaIndisponivel disponibilidade={loja} />
          <RegrasDaLoja loja={loja} />
          {categorias.length > 0 ? (
            categorias.map((categoria, indice) => (
              <SecaoCategoria
                key={categoria.id}
                categoria={categoria}
                naPrimeiraDobra={indice === 0}
                disponibilidade={loja}
              />
            ))
          ) : (
            <CaixaMensagem
              tom="vazio"
              titulo="O cardápio ainda está vazio"
              texto="Esta loja ainda não publicou nenhum produto. Volte mais tarde."
            />
          )}
        </main>
      </AgentMain>
      <AgentSkip>
        <CarrinhoDaLoja slug={loja.slug} />
      </AgentSkip>
    </div>
  );
}

/** Faixa fixa no topo com um atalho por categoria; rola de lado quando não cabe. */
function AtalhosCategorias({
  categorias,
  abaixoDoCabecalhoFixo,
}: {
  readonly categorias: readonly CategoriaPublica[];
  /** No estilo compacto o cabeçalho fica fixo (`h-14`) e os atalhos grudam logo abaixo dele. */
  readonly abaixoDoCabecalhoFixo: boolean;
}) {
  return (
    <nav
      aria-label="Categorias"
      className={juntarClasses(
        'sticky z-10 border-b border-borda bg-fundo/95 backdrop-blur-sm',
        abaixoDoCabecalhoFixo ? 'top-14' : 'top-0',
      )}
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
  readonly disponibilidade: DisponibilidadeLoja;
}

function SecaoCategoria({ categoria, naPrimeiraDobra, disponibilidade }: PropriedadesSecaoCategoria) {
  const ancora = ancoraCategoria(categoria);
  return (
    <section id={ancora} aria-labelledby={`titulo-${ancora}`} className="flex scroll-mt-20 flex-col gap-3">
      <h2 id={`titulo-${ancora}`} className="font-titulo text-2xl font-extrabold tracking-tight">
        {categoria.nome}
      </h2>
      <ul className="flex flex-col gap-3">
        {categoria.produtos.map((produto) => (
          <li key={produto.id}>
            <CartaoProduto produto={produto} naPrimeiraDobra={naPrimeiraDobra} disponibilidade={disponibilidade} />
          </li>
        ))}
      </ul>
    </section>
  );
}
