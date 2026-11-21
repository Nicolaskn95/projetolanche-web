import { useId } from 'react';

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

function CaminhoDoPedido({ passos }: { readonly passos: readonly PassoPedido[] }) {
  return (
    <ol aria-label="Andamento do pedido" className="flex flex-col">
      {passos.map((passo) => (
        <li
          key={passo.status}
          aria-current={passo.situacao === 'atual' ? 'step' : undefined}
          className="relative flex min-h-11 items-start gap-3 pb-3 last:pb-0 [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:top-6 [&:not(:last-child)]:before:bottom-0 [&:not(:last-child)]:before:left-[0.6875rem] [&:not(:last-child)]:before:w-0.5 [&:not(:last-child)]:before:bg-borda"
        >
          <span aria-hidden="true" className={`relative z-10 grid size-6 shrink-0 place-items-center rounded-full border-2 ${APARENCIA_DO_PASSO[passo.situacao].marcador}`}>
            <svg viewBox="0 0 20 20" className="size-3.5 fill-current">
              <path d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z" />
            </svg>
          </span>
          <span className={APARENCIA_DO_PASSO[passo.situacao].rotulo}>
            {passo.rotulo}
            {passo.situacao === 'feito' && <span className="sr-only"> (feito)</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
