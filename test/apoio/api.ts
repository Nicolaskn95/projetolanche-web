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

/** A requisição não chega à API (sem internet, DNS, servidor fora do ar): o `fetch` rejeita. */
export const FALHA_DE_REDE = 'falha-de-rede';

/**
 * Uma resposta simulada da API: status e corpo (texto vai como está; o resto, como JSON), ou
 * `FALHA_DE_REDE`.
 */
export type RespostaSimulada = readonly [status: number, corpo?: unknown] | typeof FALHA_DE_REDE;

function criarResposta(simulada: RespostaSimulada): Response {
  if (simulada === FALHA_DE_REDE) {
    // É o que o `fetch` do navegador lança quando a requisição não sai.
    throw new TypeError('Failed to fetch');
  }
  const [status, corpo] = simulada;
  if (corpo === undefined) {
    return new Response(null, { status });
  }
  return new Response(typeof corpo === 'string' ? corpo : JSON.stringify(corpo), { status });
}

/**
 * Troca o `fetch` global por um que devolve as respostas na ordem dada, uma por chamada.
 * Uma chamada a mais que as respostas falha o teste.
 */
export function simularRespostasApi(...respostas: RespostaSimulada[]) {
  const fila = [...respostas];
  const fetchSimulado = vi.fn<(url: URL, opcoes: RequestInit) => Promise<Response>>(async () => {
    const proxima = fila.shift();
    if (!proxima) {
      throw new Error('Chamada à API sem resposta simulada.');
    }
    return criarResposta(proxima);
  });
  vi.stubGlobal('fetch', fetchSimulado);
  return fetchSimulado;
}

/** URL e opções da chamada `indice` feita ao `fetch` simulado. */
export function chamadaFeita(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice = 0) {
  const [url, opcoes] = fetchSimulado.mock.calls[indice];
  return { url: String(url), opcoes, cabecalhos: new Headers(opcoes.headers) };
}
