import type { ReactNode } from 'react';

/** Marca discreta de um estado que tira o item do cliente, como "Pausada" ou "Esgotado". */
export function MarcaDeEstado({ children }: { readonly children: ReactNode }) {
  return (
    <span className="rounded-full border border-dashed border-texto-suave px-2.5 py-0.5 text-xs font-semibold text-texto-suave">
      {children}
    </span>
  );
}
