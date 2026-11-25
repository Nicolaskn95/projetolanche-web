'use client';

import { useId } from 'react';

import { AvisoErro } from '@/componentes/base/aviso-erro';
import type { ListaPedidosPainel } from '@/contratos';
import { type Foco, useAcoesPedidos } from '@/ganchos/use-acoes-pedidos';
import { useEstornosPix } from '@/ganchos/use-estornos-pix';
import type { AcoesRecurso } from '@/ganchos/use-recurso-da-sessao';
import { listarPedidosPainel } from '@/servicos/pedidos-painel.servico';
import { useAlertaSonoro } from '@/tempo-real/use-alerta-sonoro';
import { useTempoRealPainel } from '@/tempo-real/use-tempo-real-painel';
import { type ColunaComPedidos, colunasDoKanban } from '@/utilitarios/pedidos-kanban';

import { TelaDoPainel } from '../tela-do-painel';
import { AtivarSom } from './ativar-som';
import { CartaoPedido } from './cartao-pedido';
import { AvisosDeEstorno, EstornosDeHoje } from './estornos-de-hoje';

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
}

/**
 * Uma coluna do Kanban: o título com a contagem e os cartões na ordem da API. A coluna Novo fica
 * em destaque, porque é a que pede alguém agora.
 */
function Coluna({ coluna, foco, acoesDoKanban }: PropriedadesColuna) {
  const idTitulo = useId();
  const { ocupado, aviso, avancar, encerrar } = acoesDoKanban;
  const focarTitulo = foco !== null && 'colunaId' in foco && foco.colunaId === coluna.id;
  return (
    <section
      aria-labelledby={idTitulo}
      data-coluna={coluna.id}
      className="group flex w-5/6 max-w-80 shrink-0 snap-start flex-col gap-3 rounded-2xl border border-borda bg-borda/25 p-3 data-[coluna=novo]:border-alerta/40 data-[coluna=novo]:bg-alerta-fundo md:w-72 xl:w-auto xl:max-w-none xl:shrink"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 px-1">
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

/**
 * O Kanban (RF09, seção 5.1): as colunas de `COLUNAS_KANBAN` lado a lado. No celular e no tablet
 * a fileira desliza de lado, uma coluna de cada vez; na tela larga as cinco cabem juntas. Fica em
 * tempo real pelo canal `/painel`, com o alerta sonoro a cada pedido novo.
 */
function QuadroDePedidos({ lista, acoes }: { readonly lista: ListaPedidosPainel; readonly acoes: AcoesRecurso<ListaPedidosPainel> }) {
  const estornos = useEstornosPix();
  const acoesDoKanban = useAcoesPedidos(acoes, estornos.registrar);
  const alerta = useAlertaSonoro();
  useTempoRealPainel(acoes, alerta.tocar, estornos);
  const { aviso, foco } = acoesDoKanban;
  return (
    <div className="flex flex-col gap-4">
      {!alerta.ativo && <AtivarSom aoAtivar={alerta.ativar} />}
      <AvisosDeEstorno avisos={estornos.avisos} aoFechar={estornos.fecharAviso} />
      <AvisoErro mensagem={aviso.erro} />
      <p role="status" className="text-sm font-semibold text-texto-suave empty:hidden">
        {aviso.anuncio}
      </p>
      <div className="-mx-4 flex snap-x snap-mandatory items-start gap-3 overflow-x-auto px-4 pb-2 md:-mx-8 md:px-8 xl:mx-[calc(50%-50vw+2rem)] xl:grid xl:grid-cols-5 xl:overflow-visible xl:px-0">
        {colunasDoKanban(lista.pedidos).map((coluna) => (
          <Coluna key={coluna.id} coluna={coluna} foco={foco} acoesDoKanban={acoesDoKanban} />
        ))}
      </div>
      <EstornosDeHoje estado={estornos.estado} aoTentarDeNovo={estornos.tentarDeNovo} />
    </div>
  );
}

/** Pedidos da loja em /painel/pedidos (RF09, RF26), em tempo real. */
export function TelaPedidos() {
  return (
    <TelaDoPainel
      titulo="Pedidos"
      descricao="Cada pedido da chegada à entrega. Os concluídos de hoje ficam na última coluna."
      buscar={listarPedidosPainel}
      textoCarregando="Carregando os pedidos…"
      tituloFalha="Não foi possível abrir os pedidos"
    >
      {(lista, acoes) => <QuadroDePedidos lista={lista} acoes={acoes} />}
    </TelaDoPainel>
  );
}
