import type { LojaPublica } from '@/contratos';
import { formatarCentavos } from '@/utilitarios/dinheiro';

type RegrasLoja = Pick<LojaPublica, 'pedidoMinimo' | 'tempoEstimadoEntregaMinutos' | 'tempoEstimadoRetiradaMinutos'>;

function emMinutos(minutos: number | null): string | null {
  return minutos === null ? null : `${minutos} min`;
}

/**
 * Pedido mínimo e tempos estimados da loja (RF25), como o lojista informou. O mínimo vale só
 * para entrega (dúvida E2-5). O que não foi informado (tempo `null`, mínimo zero) não aparece.
 */
export function RegrasDaLoja({ loja }: { readonly loja: RegrasLoja }) {
  const regras = [
    ['Entrega em', emMinutos(loja.tempoEstimadoEntregaMinutos)],
    ['Retirada em', emMinutos(loja.tempoEstimadoRetiradaMinutos)],
    ['Mínimo para entrega', loja.pedidoMinimo > 0 ? formatarCentavos(loja.pedidoMinimo) : null],
  ].filter((regra): regra is [string, string] => regra[1] !== null);
  if (regras.length === 0) return null;
  return (
    <ul
      aria-label="Como a loja atende"
      className="flex divide-x divide-borda rounded-2xl border border-borda bg-superficie py-3"
    >
      {regras.map(([rotulo, valor]) => (
        <li key={rotulo} className="flex min-w-0 flex-1 flex-col gap-1 px-4">
          <span className="text-xs text-texto-suave">{rotulo}</span>{' '}
          <strong className="font-titulo text-base font-extrabold tabular-nums">{valor}</strong>
        </li>
      ))}
    </ul>
  );
}
