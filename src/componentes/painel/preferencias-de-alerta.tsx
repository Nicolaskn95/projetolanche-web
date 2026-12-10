'use client';

import { type KeyboardEvent, useEffect, useRef } from 'react';

import { NOMES_DOS_SONS, type NomeSom } from '@/tempo-real/alerta-sonoro';
import { type SituacaoNotificacao, useNotificacao } from '@/tempo-real/provedor-notificacao';
import { useAlertaSonoro } from '@/tempo-real/provedor-som';

import { CLASSE_ITEM_DO_PAINEL } from './estilo-barra-de-cima';
import { IconeNavegacao } from './icones-navegacao';

const ESPESSURA_DO_TRACO = 1.75;

const ROTULO_DO_SOM: Readonly<Record<NomeSom, string>> = { bipe: 'Bipe', campainha: 'Campainha', sino: 'Sino' };

const TEXTO_DA_SITUACAO: Readonly<Record<SituacaoNotificacao, string>> = {
  desligada: 'Desligada',
  ligada: 'Ligada',
  bloqueada: 'Bloqueada no navegador. Libere nas configurações do site.',
  indisponivel: 'Este navegador não mostra notificações.',
};

/** O interruptor: trilho de 36 x 20 px com a bolinha, sem depender só da cor (a bolinha vai para a direita). */
function Trilho({ ligado }: { readonly ligado: boolean }) {
  return (
    <span
      aria-hidden
      className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full border transition-colors ${ligado ? 'border-texto bg-texto' : 'border-texto-suave bg-transparent'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 size-3.5 rounded-full transition-transform ${ligado ? 'translate-x-4 bg-superficie' : 'bg-texto-suave'}`}
      />
    </span>
  );
}

function InterruptorDaNotificacao() {
  const { situacao, alternar } = useNotificacao();
  const travado = situacao === 'bloqueada' || situacao === 'indisponivel';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={situacao === 'ligada'}
      aria-describedby="situacao-da-notificacao"
      disabled={travado}
      onClick={() => void alternar()}
      className={`${CLASSE_ITEM_DO_PAINEL} items-start justify-between disabled:opacity-70`}
    >
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex items-center gap-2.5">
          <IconeNavegacao nome="sino" className="size-4 text-texto-suave" espessura={ESPESSURA_DO_TRACO} />
          Notificação de pedido novo
        </span>
        <span id="situacao-da-notificacao" className="pl-[1.625rem] text-xs text-texto-suave">
          {TEXTO_DA_SITUACAO[situacao]}
        </span>
      </span>
      <Trilho ligado={situacao === 'ligada'} />
    </button>
  );
}

function dicaDoSomDesligado(escolhido: boolean): string {
  return escolhido ? 'Som desligado. Ligue pelo ícone de som da tela de Pedidos.' : 'Ative o som no aviso do alto da tela.';
}

/** O grupo de rádios do som: setas trocam (e tocam a prévia); só o escolhido entra na ordem do Tab. */
function EscolhaDoSom() {
  const { som, escolherSom, ligado, escolhido } = useAlertaSonoro();
  const opcoes = useRef<(HTMLButtonElement | null)[]>([]);

  function aoTeclar(evento: KeyboardEvent, indice: number) {
    const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[evento.key];
    if (passo === undefined) {
      return;
    }
    evento.preventDefault();
    const proximo = (indice + passo + NOMES_DOS_SONS.length) % NOMES_DOS_SONS.length;
    escolherSom(NOMES_DOS_SONS[proximo]);
    (opcoes.current[proximo] as HTMLButtonElement).focus();
  }

  return (
    <div role="group" aria-labelledby="titulo-do-som" className="flex flex-col gap-0.5">
      <p id="titulo-do-som" className="flex items-center gap-2.5 px-2.5 pt-1 text-sm text-texto">
        <IconeNavegacao nome="som" className="size-4 text-texto-suave" espessura={ESPESSURA_DO_TRACO} />
        Som do pedido novo
      </p>
      <div role="radiogroup" aria-labelledby="titulo-do-som" className="flex flex-col gap-0.5">
        {NOMES_DOS_SONS.map((nome, indice) => (
          <button
            key={nome}
            ref={(elemento) => {
              opcoes.current[indice] = elemento;
            }}
            type="button"
            role="radio"
            aria-checked={som === nome}
            tabIndex={som === nome ? 0 : -1}
            onClick={() => escolherSom(nome)}
            onKeyDown={(evento) => aoTeclar(evento, indice)}
            className={CLASSE_ITEM_DO_PAINEL}
          >
            <span
              aria-hidden
              className="grid size-4 shrink-0 place-items-center rounded-full border border-texto"
            >
              {som === nome && <span className="size-2 rounded-full bg-texto" />}
            </span>
            {ROTULO_DO_SOM[nome]}
          </button>
        ))}
      </div>
      {!ligado && <p className="px-2.5 pb-1 text-xs text-texto-suave">{dicaDoSomDesligado(escolhido)}</p>}
    </div>
  );
}

/**
 * As preferências de alerta deste aparelho no menu do avatar (R4-18, R4-19, S4-23): a notificação do
 * sistema e o som do pedido novo. Escolher não fecha o menu; a permissão é relida ao abrir.
 */
export function PreferenciasDeAlerta() {
  const { reler } = useNotificacao();
  useEffect(reler, [reler]);
  return (
    <section aria-label="Alertas neste aparelho" className="flex flex-col gap-0.5">
      <p className="px-2.5 pt-1 text-xs text-texto-suave">Alertas neste aparelho</p>
      <InterruptorDaNotificacao />
      <EscolhaDoSom />
    </section>
  );
}
