// Medicao do LCP do cardapio em "Slow 4G" (RNF11, F54). Rode com `npm run test:desempenho`.
// Nao cria pedido: so abre a pagina da loja (GET) com o cache vazio.
import { chromium, type Browser } from 'playwright-core';

import { CARREGAMENTOS_MEDIDOS, lerAmbiente, PERFIL_SLOW_4G, resumir } from './medicao.ts';

const CAMINHO_NAVEGADOR = process.env.CAMINHO_NAVEGADOR ?? '/usr/bin/google-chrome';
const OBSERVA_LCP = `
  window.__lcp = 0;
  new PerformanceObserver((lista) => {
    for (const e of lista.getEntries()) window.__lcp = e.startTime;
  }).observe({ type: 'largest-contentful-paint', buffered: true });
`;

/** Um carregamento frio: contexto novo (cache e armazenamento vazios), 390 px, rede e CPU limitadas. */
async function medirCarregamento(navegador: Browser, url: string): Promise<number> {
  const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  try {
    const pagina = await contexto.newPage();
    const cdp = await contexto.newCDPSession(pagina);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: PERFIL_SLOW_4G.latenciaMs,
      downloadThroughput: PERFIL_SLOW_4G.descidaBytesPorSegundo,
      uploadThroughput: PERFIL_SLOW_4G.subidaBytesPorSegundo,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: PERFIL_SLOW_4G.fatorCpu });
    await pagina.addInitScript(OBSERVA_LCP);
    const resposta = await pagina.goto(url, { waitUntil: 'load', timeout: 120_000 });
    if (!resposta?.ok()) throw new Error(`A loja respondeu ${resposta?.status()} em ${url}.`);
    await pagina.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined);
    const lcp = await pagina.evaluate(() => (window as unknown as { __lcp: number }).__lcp);
    if (!lcp) throw new Error('O navegador nao informou o LCP (a pagina nao pintou conteudo).');
    return lcp;
  } finally {
    await contexto.close();
  }
}

async function principal() {
  const { urlLoja } = lerAmbiente(process.env);
  const navegador = await chromium.launch({ executablePath: CAMINHO_NAVEGADOR, headless: true });
  try {
    console.log(`Medindo ${urlLoja} em Slow 4G, 390 px, CPU ${PERFIL_SLOW_4G.fatorCpu}x mais lenta.`);
    const inicio = Date.now();
    await medirCarregamento(navegador, urlLoja); // acorda o servico; fora da conta
    const aquecimentoMs = Date.now() - inicio;
    const medicoes: number[] = [];
    for (let i = 0; i < CARREGAMENTOS_MEDIDOS; i++) medicoes.push(Math.round(await medirCarregamento(navegador, urlLoja)));
    const r = resumir(aquecimentoMs, medicoes);
    console.log(`Carregamento que acorda o servico: ${r.aquecimentoMs} ms (fora da conta)`);
    console.log(`LCP de cada carregamento (ms): ${r.medicoesMs.join(', ')}`);
    console.log(`Mediana: ${r.medianaMs} ms | Maior: ${r.maiorMs} ms | Meta: 2500 ms | ${r.aprovado ? 'APROVADO' : 'REPROVADO'}`);
    process.exitCode = r.aprovado ? 0 : 1;
  } finally {
    await navegador.close();
  }
}

principal().catch((erro: unknown) => {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exitCode = 2;
});
