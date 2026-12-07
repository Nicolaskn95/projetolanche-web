import { type ReactNode, useId, useState } from 'react';

import { Botao } from '@/componentes/base/botao';
import { fecharFolha } from '@/componentes/base/folha';
import { Girador } from '@/componentes/base/girador';
import type { EstadoRecurso } from '@/ganchos/use-recurso-da-sessao';

export interface TextosDaLista {
  readonly carregando: string;
  readonly falha: string;
  readonly vazia: string;
}

export interface PropriedadesListaDoDia<T> {
  readonly titulo: string;
  readonly estado: EstadoRecurso<T>;
  readonly aoTentarDeNovo: () => void;
  readonly textos: TextosDaLista;
  readonly quantidade: (valor: T) => number;
  /** As linhas da lista, já com o recurso carregado e não vazio. */
  readonly linhas: (valor: T) => ReactNode;
}

function Conteudo<T>({ estado, aoTentarDeNovo, textos, quantidade, linhas }: Omit<PropriedadesListaDoDia<T>, 'titulo'>) {
  if (estado.situacao === 'carregando') {
    return (
      <p role="status" className="flex items-center gap-3 px-4 py-4 text-sm text-texto-suave">
        <Girador className="size-4" />
        {textos.carregando}
      </p>
    );
  }
  if (estado.situacao === 'falhou') {
    return (
      <div className="flex flex-col items-start gap-3 px-4 py-4">
        <p className="text-sm font-semibold text-erro">{textos.falha}</p>
        <Botao variante="secundario" onClick={aoTentarDeNovo} className="min-h-10 px-4">
          Tentar de novo
        </Botao>
      </div>
    );
  }
  if (quantidade(estado.valor) === 0) {
    return <p className="px-4 py-6 text-center text-sm text-texto-suave">{textos.vazia}</p>;
  }
  return <ul>{linhas(estado.valor)}</ul>;
}

/** Abre o `<dialog>` como modal assim que ele entra na página. */
function abrirComoModal(dialogo: HTMLDialogElement | null) {
  dialogo?.showModal();
}

function Modal<T>({ titulo, aoFechar, ...resto }: PropriedadesListaDoDia<T> & { readonly aoFechar: () => void }) {
  const idTitulo = useId();
  return (
    <dialog
      ref={abrirComoModal}
      aria-labelledby={idTitulo}
      onClose={aoFechar}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-fundo p-4 text-texto backdrop:bg-black/60 md:m-auto md:h-auto md:max-h-[85dvh] md:max-w-3xl md:rounded-3xl md:p-6"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id={idTitulo} className="font-titulo text-xl font-extrabold tracking-tight">
            {titulo}
          </h2>
          <Botao variante="secundario" onClick={fecharFolha} className="shrink-0">
            Fechar
          </Botao>
        </div>
        <div className="rounded-2xl border border-borda bg-superficie">
          <Conteudo {...resto} />
        </div>
      </div>
    </dialog>
  );
}

/**
 * Uma lista de hoje do Kanban (estornos, cancelados automaticamente): o botão com a quantidade
 * abre um modal com as linhas, para o lojista ver o que saiu das colunas. Se a lista não abrir, o
 * Kanban segue funcionando.
 */
export function ListaDoDia<T>(props: PropriedadesListaDoDia<T>) {
  const [aberta, setAberta] = useState(false);
  const quantidade = props.estado.situacao === 'pronto' ? props.quantidade(props.estado.valor) : null;
  return (
    <>
      <Botao variante="secundario" onClick={() => setAberta(true)}>
        {props.titulo}{' '}
        {quantidade !== null && <span className="rounded-full bg-borda px-2 text-sm tabular-nums">{quantidade}</span>}
      </Botao>
      {aberta && <Modal {...props} aoFechar={() => setAberta(false)} />}
    </>
  );
}
