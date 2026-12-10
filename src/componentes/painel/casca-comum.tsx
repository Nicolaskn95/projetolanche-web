'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useId, useState } from 'react';

import { Botao } from '@/componentes/base/botao';
import { Girador } from '@/componentes/base/girador';
import { useSessao } from '@/sessao/provedor-sessao';

export interface ItemNavegacao {
  readonly href: string;
  readonly rotulo: string;
  /** Link para fora da aplicação: abre em outra aba, com este texto acessível. */
  readonly externo?: { readonly rotuloAcessivel: string };
}

const CLASSE_ITEM =
  'inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-texto-suave transition-colors hover:bg-borda/40 hover:text-texto focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto aria-[current=page]:bg-texto aria-[current=page]:text-fundo';

/** Navegação em pílulas das cascas do painel e da administração; marca a página atual. */
export function NavegacaoDaCasca({ itens, rotulo }: { readonly itens: readonly ItemNavegacao[]; readonly rotulo: string }) {
  const caminho = usePathname();
  return (
    <nav aria-label={rotulo} className="-mx-1 flex gap-1 overflow-x-auto">
      {itens.map((item) =>
        item.externo ? (
          <a
            key={item.href}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.externo.rotuloAcessivel}
            className={CLASSE_ITEM}
          >
            {item.rotulo}
          </a>
        ) : (
          <Link
            key={item.href}
            href={item.href}
            aria-current={caminho === item.href ? 'page' : undefined}
            className={CLASSE_ITEM}
          >
            {item.rotulo}
          </Link>
        ),
      )}
    </nav>
  );
}

/** A saída da sessão: ela se encerra mesmo se a API falhar; o redirecionamento vem do estado. */
export function useSairDaSessao() {
  const { sair } = useSessao();
  const [saindo, setSaindo] = useState(false);

  function aoSair() {
    setSaindo(true);
    sair().catch(() => undefined);
  }

  return { saindo, aoSair };
}

/** Botão "Sair". */
export function BotaoSair() {
  const { saindo, aoSair } = useSairDaSessao();
  return (
    <Botao
      variante="secundario"
      onClick={aoSair}
      textoCarregando={saindo ? 'Saindo…' : undefined}
      className="min-h-11 px-4 text-sm"
    >
      Sair
    </Botao>
  );
}

/**
 * Faixa sob o cabeçalho enquanto a renovação da sessão não chega à API (decisão 1 da etapa 1):
 * a tela continua aberta e a renovação se repete sozinha.
 */
export function AvisoSemConexao({ continuaAberta }: { readonly continuaAberta: string }) {
  const idTitulo = useId();
  return (
    <div role="status" aria-labelledby={idTitulo} className="border-b border-erro/40 bg-erro-fundo text-erro">
      <p className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3 text-sm md:px-8">
        <Girador />
        <span>
          <strong id={idTitulo} className="font-semibold">
            Sem conexão
          </strong>
          {'. '}
          Tentando reconectar sozinho. {continuaAberta}, mas o que você salvar agora pode não chegar.
        </span>
      </p>
    </div>
  );
}

/** Tela enquanto a sessão não está pronta (ou enquanto o redirecionamento acontece). */
export function EsperaDaCasca({ texto, semConexao, continuaAberta }: { readonly texto: string; readonly semConexao: boolean; readonly continuaAberta: string }) {
  return (
    <>
      {semConexao && <AvisoSemConexao continuaAberta={continuaAberta} />}
      <main className="flex flex-1 items-center justify-center px-4">
        <p role="status" className="flex items-center gap-3 text-texto-suave">
          <Girador className="size-5" />
          {texto}
        </p>
      </main>
    </>
  );
}
