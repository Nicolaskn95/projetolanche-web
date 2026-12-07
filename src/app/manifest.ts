import type { MetadataRoute } from 'next';

/** Manifest do app do PagMenu (logo escolhida pelo dono; cor grafite da marca). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PagMenu',
    short_name: 'PagMenu',
    start_url: '/',
    display: 'standalone',
    background_color: '#111827',
    theme_color: '#111827',
    icons: [
      { src: '/marca/pagmenu-icone-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/marca/pagmenu-icone-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
