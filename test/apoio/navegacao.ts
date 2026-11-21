import { vi } from 'vitest';

/**
 * Roteador simulado de `next/navigation`. Cada arquivo de teste que o usa declara
 * `vi.mock('next/navigation', () => moduloNavegacaoSimulado)`.
 */
export const roteadorSimulado = {
  replace: vi.fn<(destino: string) => void>(),
  push: vi.fn<(destino: string) => void>(),
  refresh: vi.fn<() => void>(),
};

export const moduloNavegacaoSimulado = {
  useRouter: () => roteadorSimulado,
  usePathname: () => '/painel',
};
