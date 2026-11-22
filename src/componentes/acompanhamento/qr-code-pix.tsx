'use client';

import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

/**
 * A imagem do QR Code, gerada aqui no navegador a partir do Copia e Cola (RF06, seção 3.9);
 * nenhuma imagem vem do servidor. Fundo branco fixo: leitores de QR precisam do contraste, também no modo escuro.
 */
export function QrCodePix({ codigo }: { readonly codigo: string }) {
  const [imagem, setImagem] = useState<string | null>(null);
  useEffect(() => {
    QRCode.toString(codigo, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' }).then(
      (svg) => setImagem(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`),
      () => undefined,
    );
  }, [codigo]);
  if (imagem === null) {
    return <div aria-hidden="true" className="size-56 animate-pulse rounded-2xl bg-borda/60" />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={imagem} alt="QR Code do PIX para pagar o pedido" className="size-56 rounded-2xl bg-white" />;
}
