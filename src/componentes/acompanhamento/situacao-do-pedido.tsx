import { useId, useState } from 'react';

import { passosDoPedido, type PassoPedido } from '@/acompanhamento/passos-do-pedido';
import { ROTULOS_STATUS_PEDIDO, type PedidoPublico } from '@/contratos';
import { horaNaLoja } from '@/utilitarios/data-hora-loja';

const PARA_QUEM = { delivery: 'para entrega', retirada: 'para retirada' } as const;

/**
 * O status de agora em letra grande, para ler de relance (RF17), com a previsão no fuso da loja
 * quando o servidor já a calculou (a partir da confirmação, dúvida E2-2) e o motivo da recusa ou
 * do cancelamento (RF26). Abaixo, o caminho do pedido até o fim. Pedido recusado ou cancelado
 * não chega mais: a previsão sai de cena e o motivo fica no lugar.
 */
export function SituacaoDoPedido({ pedido }: { readonly pedido: PedidoPublico }) {
  const id = useId();
  const passos = passosDoPedido(pedido.status, pedido.tipo);
  return (
    <section aria-labelledby={id} className="flex flex-col gap-6">
      <div aria-live="polite" aria-atomic="true" className="flex flex-col gap-1">
        <p className="text-texto-suave">
          Pedido #{pedido.numero} {PARA_QUEM[pedido.tipo]}
        </p>
        <h2 id={id} className="font-titulo text-4xl leading-none font-extrabold tracking-tight text-balance">
          {ROTULOS_STATUS_PEDIDO[pedido.status]}
        </h2>
        {passos !== null && pedido.previsaoEm !== null && (
          <p className="mt-2 text-lg font-semibold">Previsão: {horaNaLoja(pedido.previsaoEm)}</p>
        )}
        {pedido.motivoCancelamento !== null && (
          <p className="mt-3 rounded-2xl border border-borda bg-superficie px-4 py-3">
            <span className="font-semibold">Motivo:</span> {pedido.motivoCancelamento}
          </p>
        )}
      </div>
      {passos !== null && <CaminhoDoPedido passos={passos} />}
    </section>
  );
}

/** Aparência de cada situação: o visto só aparece no passo feito; o leitor de tela ouve "(feito)". */
const APARENCIA_DO_PASSO = {
  feito: { marcador: 'border-principal bg-principal text-principal-contraste', rotulo: 'font-semibold' },
  atual: { marcador: 'border-principal bg-fundo ring-4 ring-principal/30 [&>svg]:invisible', rotulo: 'font-semibold' },
  a_fazer: { marcador: 'border-borda bg-fundo [&>svg]:invisible', rotulo: 'text-texto-suave' },
} as const;

/** Duração de cada linha que enche; a etapa seguinte começa quando a anterior termina (S4-6). */
const MS_POR_LINHA = 600;

interface Salto {
  readonly de: number;
  readonly ate: number;
}

function preferemMenosMovimento(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
}

/**
 * O salto de etapas a animar: só quando o pedido avança com a página aberta (na primeira
 * renderização nada anima) e só para quem não pediu menos movimento.
 */
function useSaltoAnimado(indiceAtual: number): Salto | null {
  const [visto, setVisto] = useState(indiceAtual);
  const [salto, setSalto] = useState<Salto | null>(null);
  if (indiceAtual !== visto) {
    setVisto(indiceAtual);
    setSalto(indiceAtual > visto && !preferemMenosMovimento() ? { de: visto, ate: indiceAtual } : null);
  }
  return salto;
}

function atrasoDaLinha(salto: Salto | null, indice: number): string | undefined {
  return salto !== null && indice >= salto.de && indice < salto.ate ? `${(indice - salto.de) * MS_POR_LINHA}ms` : undefined;
}

/** A linha que desce do marcador de uma etapa até a seguinte: cinza, ou na cor principal depois da etapa feita. */
function LinhaDoCaminho({ preenchida, atraso }: { readonly preenchida: boolean; readonly atraso: string | undefined }) {
  return (
    <span
      aria-hidden="true"
      data-testid="linha-do-caminho"
      data-preenchida={preenchida ? 'sim' : 'nao'}
      className="absolute top-6 bottom-0 left-[0.6875rem] w-0.5 bg-borda"
    >
      {preenchida && (
        <span
          data-animando={atraso === undefined ? undefined : ''}
          style={atraso === undefined ? undefined : { animationDelay: atraso }}
          className={`block size-full bg-principal ${atraso === undefined ? '' : 'linha-enchendo'}`}
        />
      )}
    </span>
  );
}

function CaminhoDoPedido({ passos }: { readonly passos: readonly PassoPedido[] }) {
  const indiceAtual = passos.findIndex((passo) => passo.situacao === 'atual');
  const salto = useSaltoAnimado(indiceAtual);
  return (
    <ol aria-label="Andamento do pedido" className="flex flex-col">
      {passos.map((passo, indice) => {
        const marcadorNovo = salto !== null && indice === salto.ate;
        return (
          <li
            key={passo.status}
            aria-current={passo.situacao === 'atual' ? 'step' : undefined}
            className="relative flex min-h-11 items-start gap-3 pb-3 last:pb-0"
          >
            {indice < passos.length - 1 && (
              <LinhaDoCaminho preenchida={passo.situacao === 'feito'} atraso={atrasoDaLinha(salto, indice)} />
            )}
            <span
              aria-hidden="true"
              data-marcador=""
              data-animando={marcadorNovo ? '' : undefined}
              style={marcadorNovo ? { animationDelay: `${(salto.ate - salto.de) * MS_POR_LINHA}ms` } : undefined}
              className={`relative z-10 grid size-6 shrink-0 place-items-center rounded-full border-2 ${APARENCIA_DO_PASSO[passo.situacao].marcador} ${marcadorNovo ? 'marcador-novo' : ''}`}
            >
              <svg viewBox="0 0 20 20" className="size-3.5 fill-current">
                <path d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z" />
              </svg>
            </span>
            <span className={APARENCIA_DO_PASSO[passo.situacao].rotulo}>
              {passo.rotulo}
              {passo.situacao === 'feito' && <span className="sr-only"> (feito)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
