'use client';

import dynamic from 'next/dynamic';

import { Girador } from '@/componentes/base/girador';

import type { PropriedadesAdaptadorMapa, PropriedadesMapa } from './propriedades-mapa';

export type { PinoMapa, PropriedadesMapa } from './propriedades-mapa';

/** Espaço do mapa enquanto o código dele carrega (o Leaflet só entra nas telas com mapa, sem servidor, S6-12). */
function CarregandoMapa() {
  return (
    <div role="status" className="flex h-full items-center justify-center gap-2 text-sm text-texto-suave">
      <Girador />
      Carregando o mapa…
    </div>
  );
}

const MapaLeaflet = dynamic<PropriedadesAdaptadorMapa>(() => import('./mapa-leaflet'), { ssr: false, loading: CarregandoMapa });

/** Mapa com pino e círculo opcionais, usado nas telas de endereço da loja, de entrega e do checkout. */
export function Mapa({ aviso, ...resto }: PropriedadesMapa) {
  return (
    <div className="relative h-72 overflow-hidden rounded-xl border border-borda bg-borda/30 md:h-96">
      <MapaLeaflet {...resto} />
      {aviso !== undefined && (
        <p
          role="status"
          className="absolute inset-x-3 top-3 z-1000 rounded-lg border border-alerta/40 bg-alerta-fundo px-3 py-2 text-sm font-medium text-alerta shadow-xs"
        >
          {aviso}
        </p>
      )}
    </div>
  );
}
