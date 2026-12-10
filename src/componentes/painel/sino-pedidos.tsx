'use client';

import Link from 'next/link';

import { useAgora } from '@/ganchos/use-agora';
import { useBotaoQueAbre } from '@/ganchos/use-botao-que-abre';
import { useListaPedidosNovos } from '@/tempo-real/provedor-pedidos-novos';
import { TEXTO_DADOS_CLIENTE_EXCLUIDOS } from '@/utilitarios/cliente-excluido';
import { formatarCentavos } from '@/utilitarios/dinheiro';
import { tempoRelativo } from '@/utilitarios/tempo-relativo';

import { BolinhaNovos, frasePedidosAguardando } from './bolinha-novos';
import {
  CLASSE_BOTAO_QUE_ABRE,
  CLASSE_CABECALHO_DO_PAINEL,
  CLASSE_CIRCULO_DO_BOTAO,
  CLASSE_ITEM_DO_PAINEL,
  CLASSE_PAINEL_FLUTUANTE,
} from './estilo-barra-de-cima';
import { IconeNavegacao } from './icones-navegacao';

const INTERVALO_DO_TEMPO_MS = 30_000;
const ESPESSURA_DO_TRACO = 1.75;

/** O nome do sino: "2 pedidos aguardando aceite", "1 pedido aguardando aceite" ou "Nenhum pedido aguardando aceite" (S4-12). */
function nomeDoSino(novos: number): string {
  return novos === 0 ? 'Nenhum pedido aguardando aceite' : frasePedidosAguardando(novos);
}

/** Um pedido da lista (R4-14): "Novo pedido #N" e o tempo; o nome do cliente e o total (S4-16). */
function ItemDaLista({ pedido, agora, aoEscolher }: { readonly pedido: ReturnType<typeof useListaPedidosNovos>[number]; readonly agora: number; readonly aoEscolher: () => void }) {
  return (
    <li>
      <Link href={`/painel/pedidos?pedido=${pedido.id}`} onClick={aoEscolher} className={`${CLASSE_ITEM_DO_PAINEL} flex-col items-stretch gap-0.5`}>
        <span className="flex items-baseline justify-between gap-3">
          <span className="font-medium">Novo pedido #{pedido.numero}</span>
          <time dateTime={pedido.criadoEm} className="shrink-0 text-xs text-texto-suave tabular-nums">
            {tempoRelativo(pedido.criadoEm, agora)}
          </time>
        </span>
        <span className="flex items-baseline justify-between gap-3 text-xs text-texto-suave">
          <span className="min-w-0 truncate">{pedido.cliente === null ? TEXTO_DADOS_CLIENTE_EXCLUIDOS : pedido.cliente.nome}</span>
          <span className="shrink-0 tabular-nums">{formatarCentavos(pedido.total)}</span>
        </span>
      </Link>
    </li>
  );
}

/** A lista só existe com o painel aberto: o relógio do tempo relativo só corre enquanto ela se vê. */
function ListaDeNotificacoes({ id, idTitulo, aoEscolher }: { readonly id: string; readonly idTitulo: string; readonly aoEscolher: () => void }) {
  const pedidos = useListaPedidosNovos();
  const agora = useAgora(INTERVALO_DO_TEMPO_MS);
  return (
    <div
      id={id}
      role="group"
      aria-labelledby={idTitulo}
      className={`${CLASSE_PAINEL_FLUTUANTE} absolute inset-x-2 top-full mt-1 flex max-h-[calc(100dvh-4.5rem)] flex-col sm:inset-x-auto sm:right-0 sm:w-80`}
    >
      <h2 id={idTitulo} className={CLASSE_CABECALHO_DO_PAINEL}>
        Notificações
      </h2>
      {pedidos.length === 0 ? (
        <p className="px-2.5 py-6 text-center text-sm text-texto-suave">Nenhum pedido aguardando aceite.</p>
      ) : (
        <ul className="mt-1 flex min-h-0 flex-col gap-0.5 overflow-y-auto">
          {pedidos.map((pedido) => (
            <ItemDaLista key={pedido.id} pedido={pedido} agora={agora} aoEscolher={aoEscolher} />
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * O sino da barra de cima (R4-10, R4-12): a bolinha com o número de pedidos em Novo e, no clique, a
 * lista deles. Cada item leva ao Kanban com o cartão do pedido em foco (S4-13). Não existe "lida": o
 * pedido sai da lista quando sai do Novo.
 */
export function SinoPedidos() {
  const novos = useListaPedidosNovos().length;
  const { aberto, setAberto, idPainel, raiz, botao, aoTeclar } = useBotaoQueAbre();
  const idTitulo = `${idPainel}-titulo`;
  return (
    <div ref={raiz} onKeyDown={aoTeclar} className="shrink-0 sm:relative">
      <button
        ref={botao}
        type="button"
        aria-expanded={aberto}
        aria-controls={idPainel}
        aria-label={nomeDoSino(novos)}
        onClick={() => setAberto(!aberto)}
        className={CLASSE_BOTAO_QUE_ABRE}
      >
        <span className={CLASSE_CIRCULO_DO_BOTAO}>
          <IconeNavegacao nome="sino" className="size-5" espessura={ESPESSURA_DO_TRACO} />
          <BolinhaNovos novos={novos} posicao="canto" />
        </span>
      </button>
      {aberto && <ListaDeNotificacoes id={idPainel} idTitulo={idTitulo} aoEscolher={() => setAberto(false)} />}
    </div>
  );
}
