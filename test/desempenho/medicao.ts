// Regras puras da medicao do LCP do cardapio (RNF11, F54). O navegador fica em executar.ts.

export const LIMITE_LCP_MS = 2500;
export const CARREGAMENTOS_MEDIDOS = 5;

/** "Slow 4G" do Lighthouse para celular (secao 12.12). Bytes por segundo = bits / 8. */
export const PERFIL_SLOW_4G = {
  latenciaMs: 150,
  descidaBytesPorSegundo: 200_000,
  subidaBytesPorSegundo: 93_750,
  fatorCpu: 4,
} as const;

type Variaveis = Record<string, string | undefined>;

function exigir(env: Variaveis, nome: string): string {
  const valor = env[nome]?.trim();
  if (!valor) throw new Error(`Defina ${nome} para medir.`);
  return valor;
}

function lerUrl(texto: string): URL {
  try {
    const url = new URL(texto);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url;
  } catch {
    // cai no erro abaixo
  }
  throw new Error('URL_AMBIENTE_MEDICAO deve ser um endereco http(s) completo.');
}

function ehProducao(host: string, dominios: string[]): boolean {
  return dominios.some((dominio) => host === dominio || host.endsWith(`.${dominio}`));
}

export function lerAmbiente(env: Variaveis): { urlLoja: string } {
  const url = lerUrl(exigir(env, 'URL_AMBIENTE_MEDICAO'));
  const slug = exigir(env, 'SLUG_LOJA_MEDICAO');
  const dominios = exigir(env, 'DOMINIOS_PRODUCAO')
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('SLUG_LOJA_MEDICAO so aceita letras minusculas, numeros e hifen.');
  if (ehProducao(url.hostname, dominios)) throw new Error('Recusado: o endereco e do dominio de producao.');
  return { urlLoja: `${url.origin}/${slug}` };
}

export function mediana(valores: number[]): number {
  const ordenados = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(ordenados.length / 2);
  return ordenados.length % 2 ? ordenados[meio] : (ordenados[meio - 1] + ordenados[meio]) / 2;
}

export function resumir(aquecimentoMs: number, medicoesMs: number[]) {
  const medianaMs = mediana(medicoesMs);
  return { aquecimentoMs, medicoesMs, medianaMs, maiorMs: Math.max(...medicoesMs), aprovado: medianaMs <= LIMITE_LCP_MS };
}
