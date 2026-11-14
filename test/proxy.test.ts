// @vitest-environment node
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';

import { proxy } from '@/proxy';
import { CAMINHO_NAO_ENCONTRADO } from '@/utilitarios/classificar-caminho';

function responder(caminho: string) {
  return proxy(new NextRequest(`http://localhost:3000${caminho}`));
}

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
});
