import { vi } from 'vitest';

/** Base da API usada nos testes; nenhum teste chega à rede. */
export const URL_API_TESTE = 'http://api.teste';

/**
 * Troca o `fetch` global por um que responde sempre com `status` e `corpo`. Um corpo texto
 * vai como está (para simular HTML ou corpo vazio); qualquer outro vai como JSON.
 */
export function simularRespostaApi(status: number, corpo: unknown) {
  const texto = typeof corpo === 'string' ? corpo : JSON.stringify(corpo);
  const fetchSimulado = vi.fn(async () => new Response(texto, { status }));
  vi.stubGlobal('fetch', fetchSimulado);
  return fetchSimulado;
}

/** Configura a base da API vista pelo navegador e pelo servidor do Next.js. */
export function configurarBaseApi() {
  vi.stubEnv('NEXT_PUBLIC_URL_API', URL_API_TESTE);
  vi.stubEnv('URL_API_INTERNA', URL_API_TESTE);
}
