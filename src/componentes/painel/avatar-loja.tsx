'use client';

import { useState } from 'react';

import Link from 'next/link';

import { useBotaoQueAbre } from '@/ganchos/use-botao-que-abre';

import { useSairDaSessao } from './casca-comum';

/** Iniciais: primeira letra de cada uma das duas primeiras palavras, em maiúscula (S4-11). */
export function iniciaisDaLoja(nome: string): string {
  return nome
    .split(' ')
    .filter((palavra) => palavra !== '')
    .slice(0, 2)
    .map((palavra) => (Array.from(palavra)[0] as string).toLocaleUpperCase('pt-BR'))
    .join('');
}

const FOCO = 'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto';
const CLASSE_ITEM = `flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm font-semibold text-texto transition-colors hover:bg-borda/40 disabled:opacity-60 ${FOCO}`;

/** O círculo de 44 px: o logo da loja, ou as iniciais se não há logo ou a imagem falha. */
function Circulo({ nome, logoUrl }: { readonly nome: string; readonly logoUrl: string | null }) {
  const [falhou, setFalhou] = useState<string | null>(null);
  const mostrarLogo = logoUrl !== null && falhou !== logoUrl;
  return (
    <span className="grid size-11 place-items-center overflow-hidden rounded-full border border-borda bg-texto text-sm font-bold text-fundo">
      {mostrarLogo ? (
        // eslint-disable-next-line @next/next/no-img-element -- precisa do onError para cair nas iniciais
        <img src={logoUrl} alt="" onError={() => setFalhou(logoUrl)} className="size-full bg-superficie object-cover" />
      ) : (
        <span aria-hidden>{iniciaisDaLoja(nome)}</span>
      )}
    </span>
  );
}

/** Avatar da loja na barra de cima; abre o menu com "Perfil" e "Sair" (R4-9, S4-10). */
export function AvatarLoja({ nome, logoUrl }: { readonly nome: string; readonly logoUrl: string | null }) {
  const { aberto, setAberto, idPainel: idMenu, raiz, botao, aoTeclar } = useBotaoQueAbre();
  const { saindo, aoSair } = useSairDaSessao();

  return (
    <div ref={raiz} onKeyDown={aoTeclar} className="relative shrink-0">
      <button
        ref={botao}
        type="button"
        aria-expanded={aberto}
        aria-controls={idMenu}
        aria-label={`Conta da loja ${nome}`}
        onClick={() => setAberto(!aberto)}
        className={`rounded-full transition-opacity hover:opacity-85 ${FOCO}`}
      >
        <Circulo key={logoUrl} nome={nome} logoUrl={logoUrl} />
      </button>
      {aberto && (
        <div id={idMenu} className="absolute right-0 z-30 mt-2 flex w-44 flex-col gap-1 rounded-xl border border-borda bg-superficie p-1 shadow-lg">
          <Link href="/painel/perfil" onClick={() => setAberto(false)} className={CLASSE_ITEM}>
            Perfil
          </Link>
          <button type="button" onClick={aoSair} disabled={saindo} className={CLASSE_ITEM}>
            {saindo ? 'Saindo…' : 'Sair'}
          </button>
        </div>
      )}
    </div>
  );
}
