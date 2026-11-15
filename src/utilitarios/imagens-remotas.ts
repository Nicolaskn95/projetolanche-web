/**
 * Padrões de `images.remotePatterns` do Next.js: libera as imagens (logo e fotos) servidas
 * pelo armazenamento, cuja base é `ARMAZENAMENTO_URL_PUBLICA` (seção 9.3). Sem a variável,
 * nenhum host externo é liberado.
 */
export function padroesImagensRemotas(urlPublica: string | undefined): URL[] {
  if (!urlPublica) {
    return [];
  }
  return [new URL(`${urlPublica.replace(/\/$/, '')}/**`)];
}
