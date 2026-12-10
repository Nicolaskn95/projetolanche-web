'use client';

import { useRouter } from 'next/navigation';
import { type KeyboardEvent, useEffect, useId, useState } from 'react';

import { AvisoErro } from '@/componentes/base/aviso-erro';
import type { ListaPedidosPainel, PedidoPainel } from '@/contratos';
import { type Foco, useAcoesPedidos } from '@/ganchos/use-acoes-pedidos';
import { useTelaLarga } from '@/ganchos/use-tela-larga';
import { useAgora } from '@/ganchos/use-agora';
import { useCanceladosAutomaticamente } from '@/ganchos/use-cancelados-automaticamente';
import { useEstornosPix } from '@/ganchos/use-estornos-pix';
import { useFaixasAceite } from '@/ganchos/use-faixas-aceite';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { listarPedidosPainel } from '@/servicos/pedidos-painel.servico';
import { useAlertaSonoro } from '@/tempo-real/provedor-som';
import { useTempoRealPainel } from '@/tempo-real/use-tempo-real-painel';
import { type ColunaComPedidos, colunasDoKanban } from '@/utilitarios/pedidos-kanban';
import { type SituacaoDoAceite, situacaoDoAceite } from '@/utilitarios/prazo-aceite';

import { TelaDoPainel } from '../tela-do-painel';
import { BotaoSom } from './botao-som';
import { CanceladosAutomaticamente } from './cancelados-automaticamente';
import { CartaoPedido } from './cartao-pedido';
import { AvisosDeEstorno, EstornosDeHoje } from './estornos-de-hoje';

/** O relógio das faixas do Novo: recalcula a cada 15 s, sem pedir nada à API. */
const INTERVALO_DO_RELOGIO_MS = 15_000;

function focarAoAparecer(elemento: HTMLElement | null) {
  elemento?.focus();
}

function contagem(quantidade: number): string {
  return quantidade === 1 ? '1 pedido' : `${quantidade} pedidos`;
}

interface PropriedadesColuna {
  readonly coluna: ColunaComPedidos;
  readonly foco: Foco | null;
  readonly acoesDoKanban: ReturnType<typeof useAcoesPedidos>;
  /** A faixa de cada cartão da coluna Novo (item 14). */
  readonly aceiteDe: (pedido: PedidoPainel) => SituacaoDoAceite;
  /** No celular a coluna vive dentro de uma aba: o título já está na aba, com a contagem. */
  readonly emAba?: boolean;
}

/**
 * Uma coluna do Kanban: o título com a contagem e os cartões na ordem da API. A coluna Novo fica
 * em destaque, porque é a que pede alguém agora.
 */
function Coluna({ coluna, foco, acoesDoKanban, aceiteDe, emAba }: PropriedadesColuna) {
  const idTitulo = useId();
  const { ocupado, aviso, avancar, encerrar } = acoesDoKanban;
  const focarTitulo = foco !== null && 'colunaId' in foco && foco.colunaId === coluna.id;
  return (
    <section
      aria-labelledby={idTitulo}
      data-coluna={coluna.id}
      data-em-aba={emAba}
      className="group flex w-5/6 max-w-80 shrink-0 snap-start flex-col gap-3 rounded-2xl border border-borda bg-borda/25 p-3 data-[coluna=novo]:border-alerta/40 data-[coluna=novo]:bg-alerta-fundo data-[em-aba=true]:w-full data-[em-aba=true]:max-w-none md:w-72 xl:w-auto xl:max-w-none xl:shrink"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 px-1 data-[em-aba=true]:sr-only" data-em-aba={emAba}>
        <h2
          ref={focarTitulo ? focarAoAparecer : undefined}
          id={idTitulo}
          tabIndex={-1}
          className="font-titulo text-lg font-extrabold tracking-tight whitespace-nowrap group-data-[coluna=novo]:text-alerta focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto"
        >
          {coluna.titulo}
        </h2>
        <p className="text-sm font-semibold whitespace-nowrap text-texto-suave tabular-nums">{contagem(coluna.pedidos.length)}</p>
      </div>
      {coluna.pedidos.length === 0 ? (
        <p className="rounded-xl border border-dashed border-borda px-4 py-6 text-center text-sm text-texto-suave">
          Nenhum pedido aqui.
        </p>
      ) : (
        <ol aria-label={coluna.titulo} className="flex flex-col gap-3">
          {coluna.pedidos.map((pedido) => (
            <CartaoPedido
              key={pedido.id}
              pedido={pedido}
              aceite={aceiteDe(pedido)}
              ocupado={ocupado}
              erro={aviso.erro}
              focar={foco !== null && 'pedidoId' in foco && foco.pedidoId === pedido.id}
              aoAvancar={(entrada, aoFalharLocal) => avancar(pedido, entrada, aoFalharLocal)}
              aoEncerrar={(tipo, entrada) => void encerrar(pedido, coluna.id, tipo, entrada)}
            />
          ))}
        </ol>
      )}
    </section>
  );
}

/** Navegação por setas entre as abas (padrão WAI-ARIA de tabs): volta ao fim e vai ao começo. */
function indiceDaSeta(tecla: string, atual: number, total: number): number | null {
  const destinos: Record<string, number> = {
    ArrowRight: (atual + 1) % total,
    ArrowLeft: (atual - 1 + total) % total,
    Home: 0,
    End: total - 1,
  };
  return destinos[tecla] ?? null;
}

/**
 * O Kanban no celular (item 5 da rc.3): uma aba por coluna de `COLUNAS_KANBAN`, com a quantidade
 * de pedidos, e uma coluna por vez. A aba aberta é guardada pelo id da coluna.
 */
function ColunasEmAbas({ colunas, ...resto }: Omit<PropriedadesColuna, 'coluna' | 'emAba'> & { readonly colunas: readonly ColunaComPedidos[] }) {
  const { foco } = resto;
  const prefixo = useId();
  const [abertaId, setAbertaId] = useState(colunas[0].id);
  const indice = Math.max(0, colunas.findIndex((coluna) => coluna.id === abertaId));
  const aberta = colunas[indice];
  const pedidoEmFoco = foco !== null && 'pedidoId' in foco ? foco.pedidoId : null;
  const colunaDoFoco = colunas.find(({ pedidos }) => pedidos.some(({ id }) => id === pedidoEmFoco))?.id;

  // Abrir um pedido pela lista do sino (S4-13): quando o foco vai a outro pedido, abre a aba da coluna dele.
  const [pedidoVisto, setPedidoVisto] = useState(pedidoEmFoco);
  if (pedidoVisto !== pedidoEmFoco) {
    setPedidoVisto(pedidoEmFoco);
    if (colunaDoFoco !== undefined) {
      setAbertaId(colunaDoFoco);
    }
  }

  function aoTeclar(evento: KeyboardEvent<HTMLDivElement>) {
    const destino = indiceDaSeta(evento.key, indice, colunas.length);
    if (destino !== null) {
      evento.preventDefault();
      setAbertaId(colunas[destino].id);
      (document.getElementById(`${prefixo}-aba-${colunas[destino].id}`) as HTMLElement).focus();
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" aria-label="Colunas dos pedidos" onKeyDown={aoTeclar} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {colunas.map((coluna) => (
          <button
            key={coluna.id}
            id={`${prefixo}-aba-${coluna.id}`}
            type="button"
            role="tab"
            aria-selected={coluna.id === aberta.id}
            aria-controls={`${prefixo}-painel`}
            tabIndex={coluna.id === aberta.id ? 0 : -1}
            data-coluna={coluna.id}
            onClick={() => setAbertaId(coluna.id)}
            className="flex min-h-12 shrink-0 items-center gap-2 rounded-full border border-borda bg-superficie px-4 text-sm font-semibold whitespace-nowrap focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto aria-selected:border-texto aria-selected:bg-texto aria-selected:text-fundo data-[coluna=novo]:text-alerta aria-selected:data-[coluna=novo]:text-fundo"
          >
            {coluna.titulo}
            <span className="rounded-full bg-borda px-2 tabular-nums text-texto">{coluna.pedidos.length}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${prefixo}-painel`} aria-labelledby={`${prefixo}-aba-${aberta.id}`}>
        <Coluna coluna={aberta} {...resto} emAba />
      </div>
    </div>
  );
}

/**
 * Abre o pedido que a lista do sino pediu (`?pedido=`, S4-13): põe o foco no cartão dele, se está no
 * quadro, e tira o parâmetro da URL para voltar ou recarregar não repetir.
 */
function useAbrirPedido(pedidoId: string | undefined, focarEm: (foco: Foco) => void) {
  const roteador = useRouter();
  useEffect(() => {
    if (pedidoId === undefined) {
      return;
    }
    // Pedido que já saiu do quadro: o foco não acha cartão e só o Kanban abre.
    focarEm({ pedidoId });
    roteador.replace('/painel/pedidos');
    // Só quando o pedido pedido muda: a lista seguinte (tempo real) não pode repetir o foco.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedidoId]);
}

/**
 * O Kanban (RF09, seção 5.1): as colunas de `COLUNAS_KANBAN` lado a lado. No celular e no tablet
 * a fileira desliza de lado, uma coluna de cada vez; na tela larga as cinco cabem juntas. Fica em
 * tempo real pelo canal `/painel`, com o alerta sonoro a cada pedido novo.
 */
function QuadroDePedidos({ lista, acoes, pedidoAbrir }: { readonly lista: ListaPedidosPainel; readonly acoes: AcoesRecurso<ListaPedidosPainel>; readonly pedidoAbrir?: string }) {
  const estornos = useEstornosPix();
  const acoesDoKanban = useAcoesPedidos(acoes, estornos.registrar);
  const alerta = useAlertaSonoro();
  const cancelados = useCanceladosAutomaticamente(alerta.tocarCancelamento);
  const { faixas, recarregar: recarregarFaixas } = useFaixasAceite();
  useTempoRealPainel(acoes, alerta.tocar, { estornos, cancelados, loja: { recarregar: recarregarFaixas } });
  const agora = useAgora(INTERVALO_DO_RELOGIO_MS);
  const { aviso, foco } = acoesDoKanban;
  useAbrirPedido(pedidoAbrir, acoesDoKanban.focarEm);
  const larga = useTelaLarga();
  const colunas = colunasDoKanban(lista.pedidos);
  const propriedadesDasColunas = { foco, acoesDoKanban, aceiteDe: (pedido: PedidoPainel) => situacaoDoAceite(pedido, faixas, agora) };
  const avisos = [...estornos.avisos, ...cancelados.avisos];
  function fecharAviso(texto: string) {
    estornos.fecharAviso(texto);
    cancelados.fecharAviso(texto);
  }
  return (
    <div className="flex flex-col gap-4">
      {alerta.escolhido && <BotaoSom ligado={alerta.ligado} aoAlternar={alerta.alternar} />}
      <AvisosDeEstorno avisos={avisos} aoFechar={fecharAviso} />
      <AvisoErro mensagem={aviso.erro} />
      <p role="status" className="text-sm font-semibold text-texto-suave empty:hidden">
        {aviso.anuncio}
      </p>
      {larga ? (
        <div className="-mx-4 flex snap-x snap-mandatory items-start gap-3 overflow-x-auto px-4 pb-2 md:-mx-8 md:px-8 xl:mx-0 xl:grid xl:grid-cols-[repeat(5,minmax(0,1fr))] xl:overflow-visible xl:px-0">
          {colunas.map((coluna) => (
            <Coluna key={coluna.id} coluna={coluna} {...propriedadesDasColunas} />
          ))}
        </div>
      ) : (
        <ColunasEmAbas colunas={colunas} {...propriedadesDasColunas} />
      )}
      <div className="flex flex-wrap gap-3">
        <EstornosDeHoje estado={estornos.estado} aoTentarDeNovo={estornos.tentarDeNovo} />
        <CanceladosAutomaticamente estado={cancelados.estado} aoTentarDeNovo={cancelados.tentarDeNovo} />
      </div>
    </div>
  );
}

/** Pedidos da loja em /painel/pedidos (RF09, RF26), em tempo real. */
export function TelaPedidos({ pedidoAbrir }: { readonly pedidoAbrir?: string }) {
  return (
    <TelaDoPainel
      titulo="Pedidos"
      descricao="Cada pedido da chegada à entrega. Os concluídos de hoje ficam na última coluna."
      buscar={listarPedidosPainel}
      textoCarregando="Carregando os pedidos…"
      tituloFalha="Não foi possível abrir os pedidos"
    >
      {(lista, acoes) => <QuadroDePedidos lista={lista} acoes={acoes} pedidoAbrir={pedidoAbrir} />}
    </TelaDoPainel>
  );
}
