import { afterEach, describe, expect, it, vi } from 'vitest';

import { SLUGS_RESERVADOS } from '@/contratos';
import { classificarCaminho, ehPaginaDoPedido, ehSlugDeLoja } from '@/utilitarios/classificar-caminho';

describe('classificarCaminho', () => {
  it('trata a raiz como página da plataforma', () => {
    expect(classificarCaminho('/')).toBe('plataforma');
  });

  it.each(['/painel', '/painel/', '/painel/cardapio', '/admin', '/admin/lojas'])(
    'trata %s como área da plataforma',
    (caminho) => {
      expect(classificarCaminho(caminho)).toBe('plataforma');
    },
  );

  it.each(['/loja1', '/lanche-do-ze', '/abc', '/loja1/qualquer/coisa', `/${'a'.repeat(40)}`])(
    'trata %s como cardápio de loja',
    (caminho) => {
      expect(classificarCaminho(caminho)).toBe('loja');
    },
  );

  it('nunca trata um slug reservado como loja', () => {
    const reservadosSemArea = SLUGS_RESERVADOS.filter((s) => s !== 'painel' && s !== 'admin');
    const classes = new Set(reservadosSemArea.map((slug) => classificarCaminho(`/${slug}/x`)));

    expect(reservadosSemArea.length).toBeGreaterThan(0);
    expect([...classes]).toEqual(['inexistente']);
  });

  it.each([
    '/ab',
    `/${'a'.repeat(41)}`,
    '/Loja1',
    '/-loja',
    '/loja-',
    '/loja_1',
    '/favicon.ico',
    '/_next',
    '/%20loja',
  ])('trata %s, fora do formato de slug, como inexistente', (caminho) => {
    expect(classificarCaminho(caminho)).toBe('inexistente');
  });

  it.each(['/llms.txt', '/llms-full.txt', '/api/affordances/md', '/api/affordances/md/lanche-x'])(
    'trata %s, rota das páginas em markdown para agentes, como plataforma',
    (caminho) => {
      expect(classificarCaminho(caminho)).toBe('plataforma');
    },
  );

  it.each(['/api/affordances/mdx', '/api/affordances', '/llms.txt/x', '/x/llms.txt'])(
    'não estende a rota de agentes a %s',
    (caminho) => {
      expect(classificarCaminho(caminho)).toBe('inexistente');
    },
  );

  it('não confunde trecho que só começa com o nome de uma área', () => {
    expect(classificarCaminho('/painel-do-ze')).toBe('loja');
    expect(classificarCaminho('/administradora')).toBe('loja');
  });
});

describe('ehSlugDeLoja', () => {
  it('aceita slug no formato e não reservado', () => {
    expect(ehSlugDeLoja('loja1')).toBe(true);
  });

  it('recusa slug reservado e slug fora do formato', () => {
    expect(ehSlugDeLoja('painel')).toBe(false);
    expect(ehSlugDeLoja('api')).toBe(false);
    expect(ehSlugDeLoja('Loja1')).toBe(false);
  });
});

describe('classificarCaminho em produção (markdown para agentes desligado)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(['/llms.txt', '/llms-full.txt', '/api/affordances/md/loja1'])(
    'trata %s como inexistente',
    (caminho) => {
      expect(classificarCaminho(caminho)).toBe('plataforma');
      vi.stubEnv('NODE_ENV', 'production');
      expect(classificarCaminho(caminho)).toBe('inexistente');
    },
  );

  it('mantém a raiz, o painel e as lojas', () => {
    vi.stubEnv('NODE_ENV', 'production');

    expect(['/', '/painel', '/loja1'].map(classificarCaminho)).toEqual(['plataforma', 'plataforma', 'loja']);
  });
});

describe('ehPaginaDoPedido', () => {
  it.each(['/loja1/pedidos/abc', '/loja1/pedidos/abc/'])('%s é a página do pedido', (caminho) => {
    expect(ehPaginaDoPedido(caminho)).toBe(true);
  });

  it.each(['/loja1', '/loja1/pedidos', '/loja1/pedidos/abc/x', '/pedidos/abc', '/loja1/checkout/abc'])(
    '%s não é',
    (caminho) => {
      expect(ehPaginaDoPedido(caminho)).toBe(false);
    },
  );
});
