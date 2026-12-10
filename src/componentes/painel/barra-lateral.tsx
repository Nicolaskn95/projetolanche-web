'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type SyntheticEvent, useEffect, useId, useRef, useState } from 'react';

import { LinkTexto } from '@/componentes/base/link-texto';
import { LogoPagMenu } from '@/componentes/marca/logo-pagmenu';
import { useMenuRecolhido } from '@/ganchos/use-menu-recolhido';
import { usePedidosNovos } from '@/tempo-real/provedor-pedidos-novos';

import { AvatarLoja } from './avatar-loja';
import { BolinhaNovos, frasePedidosAguardando } from './bolinha-novos';
import { BotaoSair } from './casca-comum';
import { CLASSE_BARRA_DE_CIMA } from './estilo-barra-de-cima';
import { IconeNavegacao } from './icones-navegacao';
import { SinoPedidos } from './sino-pedidos';

export interface DestinoPainel {
  readonly href: string;
  readonly rotulo: string;
}

interface PropriedadesBarra {
  readonly destinos: readonly DestinoPainel[];
  readonly nomeLoja: string;
  readonly logoUrl: string | null;
  readonly slugLoja: string;
}

const FOCO = 'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto';
const CLASSE_LINK = `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-texto-suave transition-colors hover:bg-borda/40 hover:text-texto aria-[current=page]:bg-texto aria-[current=page]:text-fundo ${FOCO}`;
const CLASSE_BOTAO_ICONE = `grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl text-texto transition-colors hover:bg-borda/40 active:bg-borda ${FOCO}`;

function LinkCardapio({ slug }: { readonly slug: string }) {
  return (
    <LinkTexto href={`/${slug}`} target="_blank" rel="noopener" className="text-sm font-medium text-texto-suave">
      Ver meu cardápio <span className="sr-only">(abre em nova aba)</span>
    </LinkTexto>
  );
}

const HREF_PEDIDOS = '/painel/pedidos';

/** O nome do link: "Pedidos, 2 aguardando aceite" no destino dos pedidos; só o rótulo sem nenhum aguardando (R4-4). */
function rotuloDoDestino(destino: DestinoPainel, novos: number): string {
  return destino.href === HREF_PEDIDOS && novos > 0 ? `${destino.rotulo}, ${novos} aguardando aceite` : destino.rotulo;
}

/** O ícone do destino; em Pedidos com a barra recolhida, a bolinha com o número fica sobre o ícone. */
function IconeDoDestino({ href, novos, recolhida }: { readonly href: string; readonly novos: number; readonly recolhida?: boolean }) {
  return (
    <span className="relative flex shrink-0">
      <IconeNavegacao nome={href} />
      {recolhida && href === HREF_PEDIDOS && <BolinhaNovos novos={novos} />}
    </span>
  );
}

/** O nome do botão do menu no celular: "Abrir menu, 2 pedidos aguardando aceite" (singular com 1). */
function nomeDoBotaoMenu(novos: number): string {
  return novos === 0 ? 'Abrir menu' : `Abrir menu, ${frasePedidosAguardando(novos)}`;
}

interface Dica {
  readonly rotulo: string;
  readonly topo: number;
}

/** Dica de um link recolhido; fica fixa na tela porque a lista rola e cortaria uma dica ao lado. */
function mostrarDica(evento: SyntheticEvent<HTMLElement>, rotulo: string): Dica {
  const caixa = evento.currentTarget.getBoundingClientRect();
  return { rotulo, topo: caixa.top + caixa.height / 2 };
}

function ListaDestinos({ destinos, recolhida }: { readonly destinos: readonly DestinoPainel[]; readonly recolhida?: boolean }) {
  const caminho = usePathname();
  const [dica, setDica] = useState<Dica | null>(null);
  const esconder = () => setDica(null);
  const novos = usePedidosNovos();
  return (
    <nav aria-label="Painel" className="flex flex-col gap-1">
      {destinos.map((destino) => {
        const rotulo = rotuloDoDestino(destino, novos);
        return (
          <Link
            key={destino.href}
            href={destino.href}
            aria-current={caminho === destino.href ? 'page' : undefined}
            aria-label={rotulo === destino.rotulo ? undefined : rotulo}
            onMouseEnter={recolhida ? (evento) => setDica(mostrarDica(evento, rotulo)) : undefined}
            onFocus={recolhida ? (evento) => setDica(mostrarDica(evento, rotulo)) : undefined}
            onMouseLeave={esconder}
            onBlur={esconder}
            className={CLASSE_LINK}
          >
            <IconeDoDestino href={destino.href} novos={novos} recolhida={recolhida} />
            <span className={recolhida ? 'sr-only' : undefined}>{destino.rotulo}</span>
            {!recolhida && destino.href === HREF_PEDIDOS && <BolinhaNovos novos={novos} posicao="aoLado" />}
          </Link>
        );
      })}
      {dica && (
        <span
          data-dica
          aria-hidden
          style={{ top: dica.topo }}
          className="pointer-events-none fixed left-[5.25rem] z-20 -translate-y-1/2 rounded-lg bg-texto px-3 py-1.5 text-sm whitespace-nowrap text-fundo shadow-md"
        >
          {dica.rotulo}
        </span>
      )}
    </nav>
  );
}

/** Barra lateral de tablet e desktop: destinos com ícone e texto, ou só os ícones quando recolhida. */
export function BarraLateral({ destinos, nomeLoja, slugLoja }: PropriedadesBarra) {
  const { recolhido, alternar } = useMenuRecolhido();
  const idMenu = useId();
  return (
    <aside className={`sticky top-0 flex h-dvh shrink-0 flex-col gap-4 border-r border-borda bg-superficie p-3 ${recolhido ? 'w-20' : 'w-64'}`}>
      <div className={recolhido ? 'flex justify-center pt-1' : 'px-2 pt-1'}>
        <LogoPagMenu variante={recolhido ? 'icone' : 'horizontal'} className={recolhido ? 'h-10' : 'h-8'} />
      </div>
      {!recolhido && (
        <div className="min-w-0 px-2">
          <p className="truncate font-titulo text-lg font-bold">{nomeLoja}</p>
          <LinkCardapio slug={slugLoja} />
        </div>
      )}
      <button
        type="button"
        aria-expanded={!recolhido}
        aria-controls={idMenu}
        aria-label={recolhido ? 'Expandir menu' : 'Recolher menu'}
        onClick={alternar}
        className={`${CLASSE_BOTAO_ICONE} ${recolhido ? 'self-center' : 'self-end'}`}
      >
        <IconeNavegacao nome={recolhido ? 'expandir' : 'recolher'} />
      </button>
      <div id={idMenu} className="-mr-1 min-h-0 flex-1 overflow-y-auto pr-1">
        <ListaDestinos destinos={destinos} recolhida={recolhido} />
      </div>
      <BotaoSair />
    </aside>
  );
}

/** Barra de cima do celular: hambúrguer, nome da loja e avatar; a navegação abre numa gaveta, com o "Sair" no fim. */
export function BarraSuperior({ destinos, nomeLoja, logoUrl, slugLoja }: PropriedadesBarra) {
  // A gaveta guarda a página em que foi aberta: ao navegar, deixa de valer e fecha.
  const [abertaEm, setAbertaEm] = useState<string | null>(null);
  const caminho = usePathname();
  const aberta = abertaEm === caminho;
  const botao = useRef<HTMLButtonElement>(null);
  const estavaAberta = useRef(false);
  const novos = usePedidosNovos();

  // Ao fechar, por qualquer caminho, o foco volta ao botão que abriu.
  useEffect(() => {
    if (estavaAberta.current && !aberta) {
      (botao.current as HTMLButtonElement).focus();
    }
    estavaAberta.current = aberta;
  }, [aberta]);

  return (
    <header className={`${CLASSE_BARRA_DE_CIMA} px-2`}>
      <button
        ref={botao}
        type="button"
        aria-expanded={aberta}
        aria-label={nomeDoBotaoMenu(novos)}
        onClick={() => setAbertaEm(caminho)}
        className={CLASSE_BOTAO_ICONE}
      >
        <span className="relative flex">
          <IconeNavegacao nome="menu" />
          <BolinhaNovos novos={novos} />
        </span>
      </button>
      <p className="min-w-0 flex-1 truncate font-titulo text-lg font-bold">{nomeLoja}</p>
      <ItensDaDireita nomeLoja={nomeLoja} logoUrl={logoUrl} />
      {aberta && <Gaveta destinos={destinos} slugLoja={slugLoja} aoFechar={() => setAbertaEm(null)} />}
    </header>
  );
}

/** Gaveta modal (`showModal`): prende o foco e fecha com Esc; o toque no fundo também fecha. */
function Gaveta({ destinos, slugLoja, aoFechar }: { readonly destinos: readonly DestinoPainel[]; readonly slugLoja: string; readonly aoFechar: () => void }) {
  const idTitulo = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => (dialogo.current as HTMLDialogElement).showModal(), []);
  return (
    <dialog
      ref={dialogo}
      aria-labelledby={idTitulo}
      onClose={aoFechar}
      onClick={(evento) => evento.target === evento.currentTarget && evento.currentTarget.close()}
      className="m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-superficie text-texto shadow-xl backdrop:bg-black/60"
    >
      <div className="flex h-full flex-col gap-4 p-3">
        <div className="flex items-center justify-between gap-2 px-2">
          <LogoPagMenu variante="horizontal" className="h-8" />
          <h2 id={idTitulo} className="sr-only">
            Menu do painel
          </h2>
          <button type="button" aria-label="Fechar menu" onClick={(evento) => (evento.currentTarget.closest('dialog') as HTMLDialogElement).close()} className={CLASSE_BOTAO_ICONE}>
            <IconeNavegacao nome="fechar" />
          </button>
        </div>
        <div className="px-2">
          <LinkCardapio slug={slugLoja} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ListaDestinos destinos={destinos} />
        </div>
        <BotaoSair />
      </div>
    </dialog>
  );
}

/** O sino, o divisor e o avatar da loja, na ponta direita das duas barras de cima (R4-12). */
function ItensDaDireita({ nomeLoja, logoUrl }: { readonly nomeLoja: string; readonly logoUrl: string | null }) {
  return (
    <div className="flex shrink-0 items-center gap-3 md:gap-4">
      <SinoPedidos />
      <span aria-hidden className="h-6 w-px bg-borda" />
      <AvatarLoja nome={nomeLoja} logoUrl={logoUrl} />
    </div>
  );
}

/** Faixa de cima de tablet e desktop, alinhada à direita: o sino dos pedidos em Novo e o avatar da loja. */
export function BarraDeCima({ nomeLoja, logoUrl }: { readonly nomeLoja: string; readonly logoUrl: string | null }) {
  return (
    <header className={`${CLASSE_BARRA_DE_CIMA} justify-end px-4 md:px-8`}>
      <ItensDaDireita nomeLoja={nomeLoja} logoUrl={logoUrl} />
    </header>
  );
}
