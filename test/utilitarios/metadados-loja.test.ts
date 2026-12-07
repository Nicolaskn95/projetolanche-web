import { describe, expect, it } from 'vitest';

import { metadadosDaLoja, METADADOS_LOJA_INEXISTENTE } from '@/utilitarios/metadados-loja';

import { cardapioFechadoSemLogo, cardapioLancheDoZe } from '../apoio/cardapio-publico';

const URL_SITE = 'https://cardapio.exemplo.com.br';

describe('metadadosDaLoja (RNF15)', () => {
  it('dá à prévia de link o nome, o logo e o endereço da loja no site', () => {
    const metadados = metadadosDaLoja(cardapioLancheDoZe.loja, URL_SITE);

    expect(metadados.title).toBe('Lanche do Zé');
    expect(metadados.metadataBase).toEqual(new URL(URL_SITE));
    expect(metadados.openGraph).toEqual({
      type: 'website',
      title: 'Lanche do Zé',
      description: 'Veja o cardápio e faça seu pedido.',
      url: '/lanche-do-ze',
      images: [{ url: cardapioLancheDoZe.loja.logoUrl, alt: 'Logo de Lanche do Zé' }],
    });
  });

  it('a aba do navegador usa a logo da própria loja como favicon', () => {
    expect(metadadosDaLoja(cardapioLancheDoZe.loja, URL_SITE).icons).toEqual({
      icon: cardapioLancheDoZe.loja.logoUrl,
      apple: '/apple-icon.png',
    });
  });

  it('loja sem logo não define ícone e vale o favicon do PagMenu', () => {
    expect(metadadosDaLoja(cardapioFechadoSemLogo.loja, URL_SITE)).not.toHaveProperty('icons');
  });

  it('sem logo, a prévia não leva imagem', () => {
    const metadados = metadadosDaLoja(cardapioFechadoSemLogo.loja, URL_SITE);

    expect(metadados.openGraph).not.toHaveProperty('images');
  });

  it('sem NEXT_PUBLIC_URL_SITE configurada, não define a base das URLs', () => {
    const metadados = metadadosDaLoja(cardapioLancheDoZe.loja, undefined);

    expect(metadados.metadataBase).toBeUndefined();
    expect(metadados.openGraph).toMatchObject({ title: 'Lanche do Zé', url: '/lanche-do-ze' });
  });

  it('loja inexistente tem título próprio', () => {
    expect(METADADOS_LOJA_INEXISTENTE.title).toBe('Loja não encontrada');
  });
});
