'use client';

import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { type RefObject, useEffect, useRef, useState } from 'react';

import { configuracaoDoMapa } from '@/configuracao/mapa';
import type { Coordenadas } from '@/contratos';
import { metrosEmKm } from '@/utilitarios/faixas-entrega';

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

/*
 * Pino e alça têm cor fixa: as imagens do mapa são sempre claras, e as cores do tema escuro sumiriam nelas.
 */

/** A ponta é o canto de baixo à direita, que o giro põe para baixo: por isso ele, e não o meio, fica no ponto. */
const ICONE_DO_PINO = L.divIcon({
  className: '',
  html: '<span class="block size-8 -translate-x-full -translate-y-full rounded-full rounded-br-none border-4 border-white bg-[#b3261e] shadow-md rotate-45 origin-bottom-right"></span>',
  iconSize: [0, 0],
});

/** Passo do raio pelas setas, em metros (o do campo); com Shift, 1 km. */
const PASSO_RAIO_METROS = 100;
const PASSO_RAIO_GRANDE_METROS = 1000;
const METROS_POR_GRAU = 111_195;

const ICONE_DA_ALCA = L.divIcon({
  className: '',
  html: '<span class="flex size-11 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center"><span class="block size-5 rounded-full border-4 border-white bg-[#17211c] shadow-md"></span></span>',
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
  // O zoom fica embaixo: em cima, o aviso da moldura o cobriria.
  const mapa = L.map(recipiente, { attributionControl: false, zoomControl: false });
  L.control.zoom({ position: 'bottomleft' }).addTo(mapa);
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

interface Vista {
  /** Segura a vista enquanto a alça é arrastada: mudar o zoom no meio tiraria a alça de baixo do dedo. */
  readonly segurar: () => void;
  /** Solta a vista e a leva para onde a tela já pediu. */
  readonly soltar: () => void;
}

/**
 * Leva o mapa ao centro e ao zoom da tela, sem animar: o Leaflet ignora uma mudança de zoom pedida durante a animação
 * de outra (ex.: digitar "10" no raio).
 */
function useVistaLeaflet(mapa: RefObject<L.Map>, { latitude, longitude }: Coordenadas, zoom: number): Vista {
  const segurando = useRef(false);
  const irParaAVista = useRef<() => void>(() => {});
  useEffect(() => {
    irParaAVista.current = () => mapa.current.setView([latitude, longitude], zoom, { animate: false });
    if (!segurando.current) {
      irParaAVista.current();
    }
  }, [mapa, latitude, longitude, zoom]);
  const [vista] = useState<Vista>(() => ({
    segurar: () => {
      segurando.current = true;
    },
    soltar: () => {
      segurando.current = false;
      irParaAVista.current();
    },
  }));
  return vista;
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

/** A alça fica na borda leste do círculo. */
function pontoDaAlca({ latitude, longitude }: Coordenadas, raioMetros: number): L.LatLngExpression {
  return [latitude, longitude + raioMetros / (METROS_POR_GRAU * Math.cos((latitude * Math.PI) / 180))];
}

type AoMudarCirculo = { current: ((metros: number) => void) | undefined };

/** Setas: direita e cima aumentam o raio; esquerda e baixo diminuem (WCAG 2.1.1). */
function raioPelaTecla(raioAtual: number, evento: KeyboardEvent): number | undefined {
  const sentido = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[evento.key];
  if (sentido === undefined) {
    return undefined;
  }
  evento.preventDefault();
  return raioAtual + sentido * (evento.shiftKey ? PASSO_RAIO_GRANDE_METROS : PASSO_RAIO_METROS);
}

function criarAlca(mapa: L.Map, centro: RefObject<Coordenadas>, raio: RefObject<number>, aoMudar: AoMudarCirculo, vista: Vista): L.Marker {
  const alca = L.marker(pontoDaAlca(centro.current, raio.current), { icon: ICONE_DA_ALCA, keyboard: true, draggable: true }).addTo(mapa);
  // A alça só existe enquanto há quem ouça (`useAlcaLeaflet`), então o aviso nunca fica sem destino.
  const avisar = (metros: number) => (aoMudar.current as (metros: number) => void)(metros);
  alca.on('dragstart', vista.segurar);
  alca.on('dragend', vista.soltar);
  alca.on('drag', () => avisar(mapa.distance([centro.current.latitude, centro.current.longitude], alca.getLatLng())));
  (alca.getElement() as HTMLElement).addEventListener('keydown', (evento) => {
    const novo = raioPelaTecla(raio.current, evento);
    if (novo !== undefined) {
      avisar(novo);
    }
  });
  return alca;
}

/** Alça do raio: existe só com círculo e com quem ouça; fica na borda do círculo e o acompanha. */
function useAlcaLeaflet(mapa: RefObject<L.Map>, centro: Coordenadas, circuloMetros: number | undefined, aoMudar: AoMudarCirculo, vista: Vista) {
  const alca = useRef<L.Marker | null>(null);
  const centroAtual = useRef(centro);
  const raioAtual = useRef(circuloMetros as number);
  const ativa = circuloMetros !== undefined && aoMudar.current !== undefined;
  useEffect(() => {
    centroAtual.current = centro;
    raioAtual.current = circuloMetros as number;
    if (!ativa) {
      alca.current?.remove();
      alca.current = null;
      return;
    }
    if (alca.current === null || !mapa.current.hasLayer(alca.current)) {
      alca.current = criarAlca(mapa.current, centroAtual, raioAtual, aoMudar, vista);
    }
    alca.current.setLatLng(pontoDaAlca(centro, raioAtual.current));
    const elemento = alca.current.getElement() as HTMLElement;
    elemento.setAttribute('aria-label', `Alça do raio: ${metrosEmKm(raioAtual.current)} km. Use as setas para mudar o raio.`);
  }, [mapa, centro, circuloMetros, ativa, aoMudar, vista]);
}

type AoTocar = (coordenadas: Coordenadas) => void;

/** Toque no mapa, ou Enter com o foco nele (o centro da vista): onde o pino deve ficar. */
function useToqueLeaflet(mapa: RefObject<L.Map>, aoTocar: AoTocar | undefined) {
  useEffect(() => {
    if (aoTocar === undefined) {
      return;
    }
    const atual = mapa.current;
    const recipiente = atual.getContainer();
    const tocar = ({ latlng }: L.LeafletMouseEvent) => aoTocar(paraCoordenadas(latlng));
    const teclar = (evento: KeyboardEvent) => {
      if (evento.key === 'Enter' && evento.target === recipiente) {
        evento.preventDefault();
        aoTocar(paraCoordenadas(atual.getCenter()));
      }
    };
    atual.on('click', tocar);
    recipiente.addEventListener('keydown', teclar);
    return () => {
      atual.off('click', tocar);
      recipiente.removeEventListener('keydown', teclar);
    };
  }, [mapa, aoTocar]);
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
  aoMudarCirculo,
  aoTocarMapa,
}: PropriedadesAdaptadorMapa) {
  const recipiente = useRef<HTMLDivElement>(null);
  const mapa = useMapaLeaflet(recipiente);
  const aoMover = useRef(aoMoverPino);
  useEffect(() => {
    aoMover.current = aoMoverPino;
  });
  const aoMudar = useRef(aoMudarCirculo);
  useEffect(() => {
    aoMudar.current = aoMudarCirculo;
  });
  const vista = useVistaLeaflet(mapa, centro, zoom);
  usePinoLeaflet(mapa, pino, rotuloPino, aoMover);
  useCirculoLeaflet(mapa, centro, circuloMetros);
  useAlcaLeaflet(mapa, centro, circuloMetros, aoMudar, vista);
  useToqueLeaflet(mapa, aoTocarMapa);
  return <div ref={recipiente} role="group" aria-label={rotulo} className="size-full" />;
}
