// @vitest-environment node
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { config, proxy } from '@/proxy';
import { CAMINHO_NAO_ENCONTRADO } from '@/utilitarios/classificar-caminho';

const ORIGEM = 'http://localhost:3000';
const HANDLER_MD = `${ORIGEM}/api/affordances/md`;

function responder(caminho: string, cabecalhos: Record<string, string> = {}) {
  return proxy(new NextRequest(`${ORIGEM}${caminho}`, { headers: cabecalhos }));
}

const PEDE_MARKDOWN = { accept: 'text/markdown' };

describe('caminhos que o proxy nem recebe (config.matcher)', () => {
  const passaPeloProxy = (caminho: string) => new RegExp(`^${config.matcher[0]}$`).test(caminho);

  it.each(['/favicon.ico', '/apple-icon.png', '/manifest.webmanifest', '/_next/static/x.js'])(
    '%s é servido direto pelo Next.js',
    (caminho) => {
      expect(passaPeloProxy(caminho)).toBe(false);
    },
  );

  it.each(['/', '/loja1', '/apple-icon.png.md', '/x/manifest.webmanifest'])('%s passa pelo proxy', (caminho) => {
    expect(passaPeloProxy(caminho)).toBe(true);
  });
});

describe('proxy', () => {
  it.each(['/', '/painel', '/admin', '/loja1', '/loja1/x'])(
    'deixa %s seguir para a rota do App Router',
    (caminho) => {
      const resposta = responder(caminho);

      expect(resposta.headers.get('x-middleware-next')).toBe('1');
      expect(resposta.headers.get('x-middleware-rewrite')).toBeNull();
    },
  );

  it.each(['/login', '/api/saude', '/Loja1', '/ab'])(
    'leva %s para a página de não encontrado, sem tratá-lo como loja',
    (caminho) => {
      const resposta = responder(caminho);

      expect(resposta.headers.get('x-middleware-rewrite')).toBe(
        `http://localhost:3000${CAMINHO_NAO_ENCONTRADO}`,
      );
    },
  );

  describe('páginas em markdown para agentes (contratos/decisoes/affordances-md.md)', () => {
    beforeEach(() => {
      // O withMd põe esse token no build; o proxy o usa para levar um bloqueio ao handler.
      vi.stubEnv('AFFORDANCES_MD_ADOPT', 'token-do-build');
    });

    it('leva /lanche-x.md ao handler de markdown da página /lanche-x', () => {
      const resposta = responder('/lanche-x.md');

      expect(resposta.headers.get('x-middleware-rewrite')).toBe(`${HANDLER_MD}/lanche-x`);
    });

    it('leva /lanche-x com Accept: text/markdown ao handler de markdown', () => {
      const resposta = responder('/lanche-x', PEDE_MARKDOWN);

      expect(resposta.headers.get('x-middleware-rewrite')).toBe(`${HANDLER_MD}/lanche-x`);
    });

    it('leva a página inicial em markdown ao handler', () => {
      const resposta = responder('/', PEDE_MARKDOWN);

      expect(resposta.headers.get('x-middleware-rewrite')).toBe(HANDLER_MD);
    });

    it.each(['/llms.txt', '/llms-full.txt', '/api/affordances/md/lanche-x'])(
      'deixa %s seguir para a sua rota',
      (caminho) => {
        const resposta = responder(caminho);

        expect(resposta.headers.get('x-middleware-next')).toBe('1');
        expect(resposta.headers.get('x-middleware-rewrite')).toBeNull();
      },
    );

    it.each([
      ['/lanche-x/pedidos/abc123.md', {}],
      ['/lanche-x/pedidos/abc123', PEDE_MARKDOWN],
    ])('recusa a versão em markdown de %s (acompanhamento do pedido)', (caminho, cabecalhos) => {
      const resposta = responder(caminho, cabecalhos);

      expect(resposta.headers.get('x-middleware-rewrite')).toBe(`${HANDLER_MD}${CAMINHO_NAO_ENCONTRADO}`);
    });

    it('a página do pedido em HTML segue normalmente', () => {
      const resposta = responder('/lanche-x/pedidos/abc123');

      expect(resposta.headers.get('x-middleware-next')).toBe('1');
    });

    it.each([
      ['/login.md', {}],
      ['/ab.md', {}],
      ['/Loja1.md', {}],
      ['/login', PEDE_MARKDOWN],
      ['/ab', PEDE_MARKDOWN],
    ])('leva %s em markdown para a página de não encontrado', (caminho, cabecalhos) => {
      const resposta = responder(caminho, cabecalhos);

      expect(resposta.headers.get('x-middleware-rewrite')).toBe(
        `${HANDLER_MD}${CAMINHO_NAO_ENCONTRADO}`,
      );
      expect(resposta.headers.get('x-middleware-request-x-affordances-md-adopt')).toBe(
        `token-do-build;200;${CAMINHO_NAO_ENCONTRADO}`,
      );
    });
  });

  describe('em produção o markdown para agentes fica desligado', () => {
    beforeEach(() => {
      vi.stubEnv('NODE_ENV', 'production');
    });
    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it.each(['/', '/painel', '/loja1', '/loja1/pedidos/abc123'])('%s segue para o App Router', (caminho) => {
      const resposta = responder(caminho);

      expect(resposta.headers.get('x-middleware-next')).toBe('1');
    });

    it.each(['/lanche-x.md', '/llms.txt', '/llms-full.txt', '/api/affordances/md/lanche-x', '/login'])(
      'leva %s para a página de não encontrado',
      (caminho) => {
        const resposta = responder(caminho);

        expect(resposta.headers.get('x-middleware-rewrite')).toBe(`${ORIGEM}${CAMINHO_NAO_ENCONTRADO}`);
      },
    );

    it('Accept: text/markdown não leva ao handler: a página responde em HTML', () => {
      const resposta = responder('/lanche-x', PEDE_MARKDOWN);

      expect(resposta.headers.get('x-middleware-next')).toBe('1');
      expect(resposta.headers.get('x-middleware-rewrite')).toBeNull();
    });
  });
});
