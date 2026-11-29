import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useReleituraLimitada } from '@/ganchos/use-releitura-limitada';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useReleituraLimitada', () => {
  it('relê no intervalo, para nas tentativas e só volta a reler depois de a condição passar por falso', () => {
    const reler = vi.fn();
    const { result, rerender } = renderHook(({ ativa }) => useReleituraLimitada(ativa, reler, 1_000, 3), {
      initialProps: { ativa: true },
    });
    expect(result.current).toBe(true);

    act(() => vi.advanceTimersByTime(3_000));
    expect(reler).toHaveBeenCalledTimes(3);
    expect(result.current).toBe(false);
    act(() => vi.advanceTimersByTime(3_000));
    expect(reler).toHaveBeenCalledTimes(3);

    rerender({ ativa: false });
    rerender({ ativa: true });
    expect(result.current).toBe(true);
    act(() => vi.advanceTimersByTime(1_000));
    expect(reler).toHaveBeenCalledTimes(4);
  });

  it('inativa: não relê nem diz que está relendo', () => {
    const reler = vi.fn();
    const { result } = renderHook(() => useReleituraLimitada(false, reler, 1_000, 3));

    act(() => vi.advanceTimersByTime(5_000));

    expect(reler).not.toHaveBeenCalled();
    expect(result.current).toBe(false);
  });
});
