import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { CONSULTA_DESKTOP, CONSULTA_TABLET, useTelaLarga } from '@/ganchos/use-tela-larga';

function simularMatchMedia(correspondeInicial: boolean) {
  let corresponde = correspondeInicial;
  let ouvinte: (() => void) | undefined;
  const remover = vi.fn();
  const matchMedia = vi.fn((consulta: string) => ({
    get matches() {
      return corresponde;
    },
    media: consulta,
    addEventListener: (_evento: string, fn: () => void) => {
      ouvinte = fn;
    },
    removeEventListener: remover,
  }));
  vi.stubGlobal('matchMedia', matchMedia);
  return {
    matchMedia,
    remover,
    mudar(novoValor: boolean) {
      corresponde = novoValor;
      ouvinte?.();
    },
  };
}

describe('useTelaLarga', () => {
  it('usa a consulta de tablet por padrão, reage a mudanças e remove o ouvinte ao desmontar', () => {
    const midia = simularMatchMedia(false);

    const { result, unmount } = renderHook(() => useTelaLarga());

    expect(midia.matchMedia).toHaveBeenCalledWith(CONSULTA_TABLET);
    expect(CONSULTA_TABLET).toBe('(min-width: 768px)');
    expect(result.current).toBe(false);

    act(() => midia.mudar(true));
    expect(result.current).toBe(true);

    unmount();
    expect(midia.remover).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('aceita a consulta de desktop', () => {
    const midia = simularMatchMedia(true);

    const { result } = renderHook(() => useTelaLarga(CONSULTA_DESKTOP));

    expect(midia.matchMedia).toHaveBeenCalledWith('(min-width: 1024px)');
    expect(result.current).toBe(true);
  });

  it('sem matchMedia, vale como larga', () => {
    vi.stubGlobal('matchMedia', undefined);

    const { result } = renderHook(() => useTelaLarga(CONSULTA_DESKTOP));

    expect(result.current).toBe(true);
  });
});
