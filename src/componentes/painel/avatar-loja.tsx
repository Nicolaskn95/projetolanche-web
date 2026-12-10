'use client';

import { useState } from 'react';

import Link from 'next/link';

import { useBotaoQueAbre } from '@/ganchos/use-botao-que-abre';

import { useSairDaSessao } from './casca-comum';
import { useSessaoLojista } from './casca-painel';
import { CLASSE_CABECALHO_DO_PAINEL, CLASSE_ITEM_DO_PAINEL, CLASSE_PAINEL_FLUTUANTE, FOCO_DA_BARRA } from './estilo-barra-de-cima';
import { IconeNavegacao } from './icones-navegacao';
import { PreferenciasDeAlerta } from './preferencias-de-alerta';

const ESPESSURA_DO_TRACO = 1.75;

/** Iniciais: primeira letra de cada uma das duas primeiras palavras, em maiúscula (S4-11). */
export function iniciaisDaLoja(nome: string): string {
  return nome
    .split(' ')
    .filter((palavra) => palavra !== '')
    .slice(0, 2)
    .map((palavra) => (Array.from(palavra)[0] as string).toLocaleUpperCase('pt-BR'))
    .join('');
}

/** O círculo de 36 px: o logo da loja, ou as iniciais se não há logo ou a imagem falha. */
function Circulo({ nome, logoUrl }: { readonly nome: string; readonly logoUrl: string | null }) {
  const [falhou, setFalhou] = useState<string | null>(null);
  const mostrarLogo = logoUrl !== null && falhou !== logoUrl;
  return (
    <span className="grid size-9 place-items-center overflow-hidden rounded-full border border-borda bg-texto text-xs font-semibold text-fundo">
      {mostrarLogo ? (
        // eslint-disable-next-line @next/next/no-img-element -- precisa do onError para cair nas iniciais
        <img src={logoUrl} alt="" onError={() => setFalhou(logoUrl)} className="size-full bg-superficie object-cover" />
      ) : (
        <span aria-hidden>{iniciaisDaLoja(nome)}</span>
      )}
    </span>
  );
}

/** Avatar da loja na barra de cima; abre o menu com o nome da loja, o e-mail, "Perfil" e "Sair" (R4-9, R4-13, S4-17). */
export function AvatarLoja({ nome, logoUrl }: { readonly nome: string; readonly logoUrl: string | null }) {
  const { aberto, setAberto, idPainel: idMenu, raiz, botao, aoTeclar } = useBotaoQueAbre();
  const { saindo, aoSair } = useSairDaSessao();
  const { usuario } = useSessaoLojista();

  return (
    <div ref={raiz} onKeyDown={aoTeclar} className="relative shrink-0">
      <button
        ref={botao}
        type="button"
        aria-expanded={aberto}
        aria-controls={idMenu}
        aria-label={`Conta da loja ${nome}`}
        onClick={() => setAberto(!aberto)}
        className={`flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full py-1 pr-2 pl-1 transition-colors hover:bg-borda/40 ${FOCO_DA_BARRA}`}
      >
        <Circulo key={logoUrl} nome={nome} logoUrl={logoUrl} />
        <IconeNavegacao nome="seta-baixo" className="size-4 text-texto-suave" espessura={ESPESSURA_DO_TRACO} />
      </button>
      {aberto && (
        <div id={idMenu} className={`${CLASSE_PAINEL_FLUTUANTE} absolute right-0 mt-1 flex max-h-[calc(100dvh-4.5rem)] w-56 flex-col gap-0.5 overflow-y-auto`}>
          <div className={`${CLASSE_CABECALHO_DO_PAINEL} mb-1 min-w-0`}>
            <p className="truncate">{nome}</p>
            <p className="truncate text-xs font-normal text-texto-suave">{usuario.email}</p>
          </div>
          <Link href="/painel/perfil" onClick={() => setAberto(false)} className={CLASSE_ITEM_DO_PAINEL}>
            <IconeNavegacao nome="usuario" className="size-4 text-texto-suave" espessura={ESPESSURA_DO_TRACO} />
            Perfil
          </Link>
          <div aria-hidden className="my-1 h-px bg-borda" />
          <PreferenciasDeAlerta />
          <div aria-hidden className="my-1 h-px bg-borda" />
          <button
            type="button"
            onClick={aoSair}
            disabled={saindo}
            className={`${CLASSE_ITEM_DO_PAINEL.replace('text-texto', 'text-erro')} hover:bg-erro-fundo disabled:opacity-60`}
          >
            <IconeNavegacao nome="sair" className="size-4" espessura={ESPESSURA_DO_TRACO} />
            {saindo ? 'Saindo…' : 'Sair'}
          </button>
        </div>
      )}
    </div>
  );
}
