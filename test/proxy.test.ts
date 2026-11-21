// @vitest-environment node
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { proxy } from '@/proxy';
import { CAMINHO_NAO_ENCONTRADO } from '@/utilitarios/classificar-caminho';

const ORIGEM = 'http://localhost:3000';
const HANDLER_MD = `${ORIGEM}/api/affordances/md`;

function responder(caminho: string, cabecalhos: Record<string, string> = {}) {
  return proxy(new NextRequest(`${ORIGEM}${caminho}`, { headers: cabecalhos }));
}

const PEDE_MARKDOWN = { accept: 'text/markdown' };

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
});
