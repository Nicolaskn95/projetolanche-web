'use client';

import { useState } from 'react';

const CHAVE = 'projetolanche:painel:menu-recolhido';

function lerPreferencia(): boolean {
  try {
    return localStorage.getItem(CHAVE) === '1';
  } catch {
    return false;
  }
}

function guardarPreferencia(recolhido: boolean): void {
  try {
    localStorage.setItem(CHAVE, recolhido ? '1' : '0');
  } catch {
    // Sem armazenamento, a escolha vale só até recarregar a tela.
  }
}

/** Se a barra lateral do painel está recolhida; a escolha fica guardada no aparelho (só a preferência). */
export function useMenuRecolhido() {
  const [recolhido, setRecolhido] = useState(lerPreferencia);

  function alternar() {
    guardarPreferencia(!recolhido);
    setRecolhido(!recolhido);
  }

  return { recolhido, alternar };
}
