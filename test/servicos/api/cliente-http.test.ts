import { describe, expect, it, vi } from 'vitest';

import { obterUrlBaseApi } from '@/servicos/api/cliente-http';

describe('obterUrlBaseApi', () => {
  it('no navegador usa NEXT_PUBLIC_URL_API', () => {
    vi.stubEnv('NEXT_PUBLIC_URL_API', 'http://navegador.teste');
    vi.stubEnv('URL_API_INTERNA', 'http://interna.teste');

    expect(obterUrlBaseApi()).toBe('http://navegador.teste');
  });

  it('no servidor do Next.js usa URL_API_INTERNA', () => {
    vi.stubGlobal('window', undefined);
    vi.stubEnv('NEXT_PUBLIC_URL_API', 'http://navegador.teste');
    vi.stubEnv('URL_API_INTERNA', 'http://interna.teste');

    expect(obterUrlBaseApi()).toBe('http://interna.teste');
  });

  it('no navegador diz que falta NEXT_PUBLIC_URL_API', () => {
    vi.stubEnv('NEXT_PUBLIC_URL_API', '');

    expect(() => obterUrlBaseApi()).toThrow('NEXT_PUBLIC_URL_API');
  });

  it('no servidor diz que falta URL_API_INTERNA', () => {
    vi.stubGlobal('window', undefined);
    vi.stubEnv('NEXT_PUBLIC_URL_API', 'http://navegador.teste');
    vi.stubEnv('URL_API_INTERNA', '');

    expect(() => obterUrlBaseApi()).toThrow('URL_API_INTERNA');
  });
});
