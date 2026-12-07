import { useState } from 'react';

import { Botao } from '@/componentes/base/botao';
import { fecharFolha } from '@/componentes/base/folha';
import { Girador } from '@/componentes/base/girador';
import { type PedidoPainel, ROTULOS_STATUS_PEDIDO } from '@/contratos';
import type { AvisoEstorno } from '@/ganchos/use-estornos-pix';
import type { EstadoRecurso } from '@/ganchos/use-recurso-da-sessao';
import { TEXTO_DADOS_CLIENTE_EXCLUIDOS } from '@/utilitarios/cliente-excluido';
import { formatarCentavos } from '@/utilitarios/dinheiro';
import { orientacaoDoEstorno, rotuloDoEstorno } from '@/utilitarios/estornos-pix';
import type { ListaEstornosPix } from '@/contratos';

/** O aviso do resultado do estorno: some só quando o lojista fecha (E3-5 (b)). */
export function AvisosDeEstorno({
  avisos,
  aoFechar,
}: {
  readonly avisos: readonly AvisoEstorno[];
  readonly aoFechar: (texto: string) => void;
}) {
  return (
    <div role="status" className="flex flex-col gap-2 empty:hidden">
      {avisos.map(({ numero, texto, falhou }) => (
        <div
          key={texto}
          data-falhou={falhou}
          className="flex items-center justify-between gap-3 rounded-xl border border-borda bg-superficie px-4 py-3 text-sm font-semibold data-[falhou=true]:border-erro/40 data-[falhou=true]:bg-erro-fundo data-[falhou=true]:text-erro"
        >
          <p>{texto}</p>
          <Botao variante="secundario" onClick={() => aoFechar(texto)} aria-label={`Fechar aviso do pedido #${numero}`} className="min-h-10 shrink-0 px-4">
            Fechar
          </Botao>
        </div>
      ))}
    </div>
  );
}

/** Uma linha: o pedido, o status dele, a situação do estorno e, se falhou, o que fazer. */
function LinhaDeEstorno({ pedido }: { readonly pedido: PedidoPainel }) {
  const orientacao = orientacaoDoEstorno(pedido);
  return (
    <li className="flex flex-col gap-1 border-t border-borda px-4 py-3 first:border-t-0">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="font-titulo text-lg font-extrabold tabular-nums">#{pedido.numero}</span>
        <span className="min-w-0 flex-1 font-semibold break-words">{pedido.cliente === null ? TEXTO_DADOS_CLIENTE_EXCLUIDOS : pedido.cliente.nome}</span>
        <span className="font-semibold tabular-nums">{formatarCentavos(pedido.total)}</span>
      </div>
      <p className="flex flex-wrap items-baseline gap-x-3 text-sm">
        <span className="text-texto-suave">{ROTULOS_STATUS_PEDIDO[pedido.status]}</span>
        <span
          data-falhou={orientacao !== null}
          className="font-semibold data-[falhou=true]:text-erro"
        >
          {rotuloDoEstorno(pedido)}
        </span>
      </p>
      {orientacao !== null && <p className="text-sm font-semibold text-erro">{orientacao}</p>}
    </li>
  );
}

function Conteudo({ estado, aoTentarDeNovo }: { readonly estado: EstadoRecurso<ListaEstornosPix>; readonly aoTentarDeNovo: () => void }) {
  if (estado.situacao === 'carregando') {
    return (
      <p role="status" className="flex items-center gap-3 px-4 py-4 text-sm text-texto-suave">
        <Girador className="size-4" />
        Carregando os estornos…
      </p>
    );
  }
  if (estado.situacao === 'falhou') {
    return (
      <div className="flex flex-col items-start gap-3 px-4 py-4">
        <p className="text-sm font-semibold text-erro">Não foi possível abrir os estornos de hoje.</p>
        <Botao variante="secundario" onClick={aoTentarDeNovo} className="min-h-10 px-4">
          Tentar de novo
        </Botao>
      </div>
    );
  }
  if (estado.valor.pedidos.length === 0) {
    return <p className="px-4 py-6 text-center text-sm text-texto-suave">Nenhum estorno hoje.</p>;
  }
  return (
    <ul>
      {estado.valor.pedidos.map((pedido) => (
        <LinhaDeEstorno key={pedido.id} pedido={pedido} />
      ))}
    </ul>
  );
}

/** Abre o `<dialog>` como modal assim que ele entra na página. */
function abrirComoModal(dialogo: HTMLDialogElement | null) {
  dialogo?.showModal();
}

type PropriedadesEstornos = { readonly estado: EstadoRecurso<ListaEstornosPix>; readonly aoTentarDeNovo: () => void };

function ModalDeEstornos({ aoFechar, ...resto }: PropriedadesEstornos & { readonly aoFechar: () => void }) {
  return (
    <dialog
      ref={abrirComoModal}
      aria-labelledby="titulo-estornos-de-hoje"
      onClose={aoFechar}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-fundo p-4 text-texto backdrop:bg-black/60 md:m-auto md:h-auto md:max-h-[85dvh] md:max-w-3xl md:rounded-3xl md:p-6"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="titulo-estornos-de-hoje" className="font-titulo text-xl font-extrabold tracking-tight">
            Estornos de hoje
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
 * "Estornos de hoje" (RF26, E3-5 (b)): o botão com a quantidade abre um modal com os PIX
 * estornados na recusa ou no cancelamento, para o lojista ver o resultado depois que o pedido
 * sai das colunas. Se a lista não abrir, o Kanban segue funcionando.
 */
export function EstornosDeHoje(props: PropriedadesEstornos) {
  const [aberto, setAberto] = useState(false);
  const quantidade = props.estado.situacao === 'pronto' ? props.estado.valor.pedidos.length : null;
  return (
    <>
      <Botao variante="secundario" onClick={() => setAberto(true)} className="self-start">
        Estornos de hoje{' '}
        {quantidade !== null && (
          <span className="rounded-full bg-borda px-2 text-sm tabular-nums">
            {quantidade}
          </span>
        )}
      </Botao>
      {aberto && <ModalDeEstornos {...props} aoFechar={() => setAberto(false)} />}
    </>
  );
}
