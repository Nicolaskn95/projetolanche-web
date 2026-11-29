'use client';

import type { ReactNode } from 'react';

import { useSomenteLeitura } from './situacao-loja';

export const TEXTO_SOMENTE_LEITURA = 'Painel somente leitura enquanto a loja estiver bloqueada.';

/**
 * Envolve o que altera dados da loja (RF33, RF14; E6-2, E6-3). Com o painel somente leitura, o texto
 * aparece acima e o `fieldset` desabilita todo botão, campo e alternância dentro, sem esconder os dados.
 * Filtros, navegação e as ações dos pedidos ficam fora desta peça.
 */
export function AreaAlteravel({ children, className = '' }: { readonly children: ReactNode; readonly className?: string }) {
  const somenteLeitura = useSomenteLeitura();
  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      {somenteLeitura && (
        <p role="note" className="max-w-prose rounded-xl border border-alerta/40 bg-alerta-fundo px-4 py-3 text-sm font-semibold leading-relaxed text-alerta">
          {TEXTO_SOMENTE_LEITURA}
        </p>
      )}
      <fieldset disabled={somenteLeitura} className="m-0 min-w-0 border-0 p-0">
        {children}
      </fieldset>
    </div>
  );
}
