'use client';

import { useEffect, useState } from 'react';

/*
 * Aviso que a exclusão dos dados do cliente (RNF09) deixa para a lista de clientes, que abre logo depois.
 * Fica só na memória da página: não vai à URL nem ao armazenamento do navegador, e vale uma vez.
 */

let pendente: string | null = null;

export function guardarAvisoClientes(texto: string): void {
  pendente = texto;
}

/** Mostra o aviso guardado e o esquece ao montar, para não voltar na próxima visita. */
export function AvisoClientes() {
  const [texto] = useState(() => pendente);
  useEffect(() => {
    pendente = null;
  }, []);
  return texto === null ? null : (
    <p role="status" className="max-w-prose text-base font-semibold">
      {texto}
    </p>
  );
}
