/**
 * Endereço do painel do GlitchTip para o item "Erros" do /admin (seção 11.43, F55). Vazio, ou sem
 * `https://` em produção, esconde o item.
 */
export function decidirUrlPainelErros(valor: string | undefined, ambiente: string | undefined): string | null {
  const url = valor?.trim();
  if (!url) {
    return null;
  }
  if (ambiente === 'production' && !url.startsWith('https://')) {
    return null;
  }
  return url;
}

/** Lê a variável num só lugar; o Next.js grava `NEXT_PUBLIC_*` no código na construção. */
export function urlPainelErros(): string | null {
  return decidirUrlPainelErros(process.env.NEXT_PUBLIC_URL_PAINEL_ERROS, process.env.NODE_ENV);
}
