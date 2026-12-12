'use client';

import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { type RefObject, useEffect, useRef } from 'react';

import { configuracaoDoMapa } from '@/configuracao/mapa';
import type { Coordenadas } from '@/contratos';

import type { PropriedadesAdaptadorMapa } from './propriedades-mapa';

/** Passo do pino pelas setas, em pixels do mapa; com Shift, o passo grande. */
const PASSO_PIXELS = 10;
const PASSO_GRANDE_PIXELS = 50;

const DESLOCAMENTO_DA_TECLA: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

const ICONE_DO_PINO = L.divIcon({
  className: '',
  html: '<span class="block size-8 -translate-x-1/2 -translate-y-full rounded-full rounded-br-none border-4 border-white bg-erro shadow-md rotate-45 origin-bottom-right"></span>',
  iconSize: [0, 0],
});

function paraCoordenadas({ lat, lng }: L.LatLng): Coordenadas {
  return { latitude: lat, longitude: lng };
}

/** Anda com o pino pelas setas (WCAG 2.1.1: o arrastar também tem caminho pelo teclado). */
function moverPelaTecla(mapa: L.Map, marcador: L.Marker, evento: KeyboardEvent): Coordenadas | undefined {
  const deslocamento = DESLOCAMENTO_DA_TECLA[evento.key];
  if (deslocamento === undefined) {
    return undefined;
  }
  evento.preventDefault();
  const passo = evento.shiftKey ? PASSO_GRANDE_PIXELS : PASSO_PIXELS;
  const ponto = mapa.latLngToContainerPoint(marcador.getLatLng()).add([deslocamento[0] * passo, deslocamento[1] * passo]);
  const novo = mapa.containerPointToLatLng(ponto);
  marcador.setLatLng(novo);
  return paraCoordenadas(novo);
}

type AoMover = { current: ((coordenadas: Coordenadas) => void) | undefined };

/** Pino com o arrastar e as setas do teclado ligados; devolve as coordenadas ao soltar (`aoMover`). */
function criarMarcador(mapa: L.Map, posicao: L.LatLngExpression, aoMover: AoMover): L.Marker {
  const marcador = L.marker(posicao, { icon: ICONE_DO_PINO, keyboard: true }).addTo(mapa);
  marcador.on('dragend', () => aoMover.current?.(paraCoordenadas(marcador.getLatLng())));
  (marcador.getElement() as HTMLElement).addEventListener('keydown', (evento) => {
    const nova = moverPelaTecla(mapa, marcador, evento);
    if (nova !== undefined) {
      aoMover.current?.(nova);
    }
  });
  return marcador;
}

function criarMapa(recipiente: HTMLElement): L.Map {
  const { urlTiles, atribuicao } = configuracaoDoMapa();
  const mapa = L.map(recipiente, { attributionControl: false });
  L.control.attribution({ prefix: false }).addTo(mapa);
  if (urlTiles) {
    L.tileLayer(urlTiles, { attribution: atribuicao, maxZoom: 19 }).addTo(mapa);
  }
  return mapa;
}

/** Cria o mapa ao montar e o desfaz ao sair; devolve a referência para os demais efeitos. */
function useMapaLeaflet(recipiente: RefObject<HTMLDivElement | null>) {
  const mapa = useRef<L.Map | null>(null);
  useEffect(() => {
    const criado = criarMapa(recipiente.current as HTMLDivElement);
    mapa.current = criado;
    return () => {
      criado.remove();
      mapa.current = null;
    };
  }, [recipiente]);
  return mapa as RefObject<L.Map>;
}

/** Mantém o pino do Leaflet igual ao das propriedades: cria, move, liga ou desliga o arrastar, e tira. */
function usePinoLeaflet(mapa: RefObject<L.Map>, pino: PropriedadesAdaptadorMapa['pino'], rotuloPino: string, aoMover: AoMover) {
  const marcador = useRef<L.Marker | null>(null);
  const latitude = pino?.coordenadas.latitude as number;
  const longitude = pino?.coordenadas.longitude as number;
  const existe = pino !== undefined;
  const arrastavel = pino?.arrastavel;
  useEffect(() => {
    if (!existe) {
      marcador.current?.remove();
      marcador.current = null;
      return;
    }
    // O pino é o mesmo enquanto o mapa for o mesmo (o foco do teclado fica nele); mapa novo, pino novo.
    if (marcador.current === null || !mapa.current.hasLayer(marcador.current)) {
      marcador.current = criarMarcador(mapa.current, [latitude, longitude], aoMover);
    }
    const atual = marcador.current;
    atual.setLatLng([latitude, longitude]);
    const elemento = atual.getElement() as HTMLElement;
    elemento.setAttribute('aria-label', `${rotuloPino}. Use as setas para mover.`);
    elemento.setAttribute('title', rotuloPino);
    (atual.dragging as L.Handler)[arrastavel ? 'enable' : 'disable']();
  }, [mapa, existe, latitude, longitude, arrastavel, rotuloPino, aoMover]);
}

/** Desenha o círculo do raio ao redor do centro, e o tira quando o raio some. */
function useCirculoLeaflet(mapa: RefObject<L.Map>, centro: Coordenadas, circuloMetros: number | undefined) {
  const { latitude, longitude } = centro;
  useEffect(() => {
    if (circuloMetros === undefined) {
      return;
    }
    const circulo = L.circle([latitude, longitude], { radius: circuloMetros }).addTo(mapa.current);
    return () => {
      circulo.remove();
    };
  }, [mapa, latitude, longitude, circuloMetros]);
}

/**
 * Adaptador do Leaflet: o único arquivo que conhece o provedor do mapa. Fala só `PropriedadesAdaptadorMapa`.
 */
export default function MapaLeaflet({
  rotulo,
  rotuloPino = 'Pino no mapa',
  centro,
  zoom,
  pino,
  circuloMetros,
  aoMoverPino,
}: PropriedadesAdaptadorMapa) {
  const recipiente = useRef<HTMLDivElement>(null);
  const mapa = useMapaLeaflet(recipiente);
  const aoMover = useRef(aoMoverPino);
  useEffect(() => {
    aoMover.current = aoMoverPino;
  });
  const { latitude, longitude } = centro;
  useEffect(() => {
    mapa.current.setView([latitude, longitude], zoom);
  }, [mapa, latitude, longitude, zoom]);
  usePinoLeaflet(mapa, pino, rotuloPino, aoMover);
  useCirculoLeaflet(mapa, centro, circuloMetros);
  return <div ref={recipiente} role="group" aria-label={rotulo} className="size-full" />;
}
