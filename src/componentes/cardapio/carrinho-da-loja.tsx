'use client';

import Link from 'next/link';
import { useId, useState } from 'react';

import { quantidadeDeUnidades, subtotal, totalDaLinha, type LinhaCarrinho } from '@/carrinho/carrinho';
import { useCarrinho } from '@/carrinho/provedor-carrinho';
import { BotaoFecharFolha, Folha, fecharFolha } from '@/componentes/base/folha';
import { QUANTIDADE_MAXIMA_POR_ITEM, TAMANHO_MAXIMO_OBSERVACAO } from '@/contratos';
import { formatarCentavos } from '@/utilitarios/dinheiro';

import { ESTILO_ACAO_LOJA, ESTILO_ACAO_SECUNDARIA_LOJA, FOCO_LOJA } from './estilos-loja';

/** "1 item" ou "3 itens". */
function textoUnidades(unidades: number): string {
  return unidades === 1 ? '1 item' : `${unidades} itens`;
}

/**
 * O carrinho no cardápio (RF03): com itens, uma barra presa ao pé da tela com a quantidade e
 * o subtotal; tocar nela abre a lista do carrinho, de onde o cliente vai ao checkout da loja do
 * `slug`. Sem itens, a barra some.
 */
export function CarrinhoDaLoja({ slug }: { readonly slug: string }) {
  const { itens } = useCarrinho();
  const [aberto, setAberto] = useState(false);
  return (
    <>
      {itens.length > 0 && (
        <div className="sticky bottom-0 z-20 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => setAberto(true)}
            className={`mx-auto flex min-h-14 w-full max-w-xl items-center gap-4 rounded-full bg-principal px-6 py-2 text-left text-principal-contraste shadow-lg transition hover:brightness-95 active:brightness-90 ${FOCO_LOJA} focus-visible:outline-offset-3`}
          >
            <span className="flex flex-1 flex-col leading-tight">
              <span className="font-bold">Ver carrinho</span>{' '}
              <span className="text-sm opacity-90">{textoUnidades(quantidadeDeUnidades(itens))}</span>
            </span>{' '}
            <span className="font-titulo text-lg font-extrabold tabular-nums">{formatarCentavos(subtotal(itens))}</span>
          </button>
        </div>
      )}
      {aberto && <ListaDoCarrinho slug={slug} aoFechar={() => setAberto(false)} />}
    </>
  );
}

/** A lista do carrinho numa folha: cada linha com quantidade, observação e remover, e o subtotal. */
function ListaDoCarrinho({ slug, aoFechar }: { readonly slug: string; readonly aoFechar: () => void }) {
  const { itens } = useCarrinho();
  const idTitulo = useId();
  return (
    <Folha idTitulo={idTitulo} aoFechar={aoFechar}>
      <div className="relative overflow-y-auto overscroll-contain">
        <BotaoFecharFolha />
        <h2 id={idTitulo} className="px-5 pt-6 pr-16 pb-2 font-titulo text-2xl font-extrabold tracking-tight">
          Seu carrinho
        </h2>
        {itens.length > 0 ? (
          <ul className="flex flex-col divide-y divide-borda">
            {itens.map((linha) => (
              <li key={linha.idLinha}>
                <LinhaDoCarrinho linha={linha} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-start gap-4 px-5 pt-2 pb-8">
            <p className="text-texto-suave">Seu carrinho está vazio. Escolha um produto no cardápio para começar.</p>
            <button
              type="button"
              onClick={fecharFolha}
              className={ESTILO_ACAO_SECUNDARIA_LOJA}
            >
              Voltar ao cardápio
            </button>
          </div>
        )}
      </div>
      {itens.length > 0 && (
        <footer className="flex flex-col gap-1 border-t border-borda bg-superficie px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <p className="flex items-baseline justify-between gap-4">
            <span id={`${idTitulo}-subtotal`} className="font-semibold">
              Subtotal
            </span>
            <output aria-labelledby={`${idTitulo}-subtotal`} aria-live="polite" className="font-titulo text-xl font-extrabold tabular-nums">
              {formatarCentavos(subtotal(itens))}
            </output>
          </p>
          <p className="text-sm text-texto-suave">Estimativa. O valor final é confirmado pela loja ao finalizar o pedido.</p>
          <Link href={`/${slug}/checkout`} className={`${ESTILO_ACAO_LOJA} mt-3 w-full`}>
            Fechar pedido
          </Link>
        </footer>
      )}
    </Folha>
  );
}

function LinhaDoCarrinho({ linha }: { readonly linha: LinhaCarrinho }) {
  const carrinho = useCarrinho();
  const id = useId();
  return (
    <article aria-labelledby={`${id}-nome`} className="flex flex-col gap-3 px-5 py-4">
      <div className="flex items-start gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 id={`${id}-nome`} className="font-titulo text-lg leading-snug font-bold text-balance">
            {linha.nomeProduto}
          </h3>
          {linha.opcoesEscolhidas.length > 0 && (
            <p className="text-sm leading-relaxed text-texto-suave">{linha.opcoesEscolhidas.join(', ')}</p>
          )}
        </div>
        <p className="font-semibold tabular-nums">{formatarCentavos(totalDaLinha(linha))}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-observacao`} className="text-sm font-semibold">
          Observação
        </label>
        <textarea
          id={`${id}-observacao`}
          rows={2}
          maxLength={TAMANHO_MAXIMO_OBSERVACAO}
          placeholder="Ex.: tirar picles"
          value={linha.observacao}
          onChange={(evento) => carrinho.alterarObservacao(linha.idLinha, evento.target.value)}
          className="w-full resize-none rounded-xl border border-borda bg-fundo px-4 py-2.5 text-base placeholder:text-texto-suave/70 hover:border-texto-suave focus-visible:border-texto focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto/30"
        />
      </div>
      <div className="flex items-center justify-between gap-4">
        <SeletorQuantidade linha={linha} aoMudar={(quantidade) => carrinho.alterarQuantidade(linha.idLinha, quantidade)} />
        <button
          type="button"
          aria-label={`Remover ${linha.nomeProduto}`}
          onClick={() => carrinho.remover(linha.idLinha)}
          className={`min-h-11 rounded-full px-4 text-sm font-semibold text-erro hover:bg-erro-fundo active:opacity-75 ${FOCO_LOJA}`}
        >
          Remover
        </button>
      </div>
    </article>
  );
}

const ESTILO_PASSO = `grid size-11 place-items-center rounded-full text-xl leading-none font-bold hover:bg-fundo active:bg-borda disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent ${FOCO_LOJA}`;

/** Menos, a quantidade e mais, entre 1 e o máximo do contrato. Remover é um botão à parte. */
function SeletorQuantidade({ linha, aoMudar }: { readonly linha: LinhaCarrinho; readonly aoMudar: (quantidade: number) => void }) {
  return (
    <div role="group" aria-label="Quantidade" className="flex items-center gap-1 rounded-full border border-borda">
      <button
        type="button"
        aria-label="Diminuir quantidade"
        disabled={linha.quantidade <= 1}
        onClick={() => aoMudar(linha.quantidade - 1)}
        className={ESTILO_PASSO}
      >
        <span aria-hidden>−</span>
      </button>
      <output aria-live="polite" className="min-w-8 text-center font-semibold tabular-nums">
        {linha.quantidade}
      </output>
      <button
        type="button"
        aria-label="Aumentar quantidade"
        disabled={linha.quantidade >= QUANTIDADE_MAXIMA_POR_ITEM}
        onClick={() => aoMudar(linha.quantidade + 1)}
        className={ESTILO_PASSO}
      >
        <span aria-hidden>+</span>
      </button>
    </div>
  );
}
