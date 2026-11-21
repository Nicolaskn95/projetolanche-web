// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GET as llmsFull } from '@/app/llms-full.txt/route';
import { GET as llmsTxt } from '@/app/llms.txt/route';

const ORIGEM = 'http://localhost:3000';

const TITULOS: Record<string, string> = {
  '/index.md': 'Seu cardápio num link',
  '/painel/cadastro.md': 'Criar a conta da loja',
  '/painel/entrar.md': 'Entrar no painel',
};

/** As versões em markdown que o índice pede à própria origem. */
const VERSOES_MARKDOWN = Object.keys(TITULOS);

let pedidas: string[];

beforeEach(() => {
  pedidas = [];
  vi.stubGlobal('fetch', async (entrada: RequestInfo | URL) => {
    const caminho = new URL(entrada instanceof Request ? entrada.url : entrada).pathname;
    pedidas.push(caminho);
    const titulo = TITULOS[caminho];
    if (!titulo) {
      return new Response('', { status: 404 });
    }
    return new Response(`---\ntitle: ${titulo}\n---\n\n# ${titulo}\n\nTexto de ${caminho}.\n`, {
      headers: { 'content-type': 'text/markdown; charset=utf-8' },
    });
  });
});

/** Só as páginas do site; o índice também consulta o `/.well-known/affordances.json`. */
function paginasPedidas(): string[] {
  return [...new Set(pedidas.filter((caminho) => !caminho.startsWith('/.well-known/')))].sort();
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('/llms.txt (contratos/decisoes/affordances-md.md)', () => {
  it('apresenta o produto e lista só o início, o cadastro e a entrada, em markdown', async () => {
    const resposta = await llmsTxt(new Request(`${ORIGEM}/llms.txt`));
    const texto = await resposta.text();

    expect(resposta.status).toBe(200);
    expect(texto).toMatch(/^# Projeto Lanche\n\n> Cardápio digital e pedidos para lanchonetes de bairro\.\n/u);
    const links = [...texto.matchAll(/\]\((\S+)\)/gu)].map(([, url]) => url).filter((url) => !url.endsWith('.txt'));
    expect(links).toEqual(VERSOES_MARKDOWN.map((caminho) => `${ORIGEM}${caminho}`));
    expect(texto).toContain('[Criar a conta da loja]');
    expect(paginasPedidas()).toEqual(VERSOES_MARKDOWN);
  });
});

describe('/llms-full.txt (contratos/decisoes/affordances-md.md)', () => {
  it('junta só o início, o cadastro e a entrada', async () => {
    const resposta = await llmsFull(new Request(`${ORIGEM}/llms-full.txt`));
    const texto = await resposta.text();

    expect(resposta.status).toBe(200);
    for (const caminho of VERSOES_MARKDOWN) {
      expect(texto).toContain(`Texto de ${caminho}.`);
    }
    expect(paginasPedidas()).toEqual(VERSOES_MARKDOWN);
  });
});
