import type { Coordenadas } from '@/contratos';

/** Pino do mapa: fixo (só mostra) ou arrastável (o lojista ou o cliente o leva até o lugar certo). */
export interface PinoMapa {
  readonly coordenadas: Coordenadas;
  readonly arrastavel: boolean;
}

/**
 * Contrato do mapa para as telas: nenhuma tela conhece o provedor (R6-1 a R6-3); trocar de provedor é trocar
 * o adaptador (`mapa-leaflet.tsx`) e a configuração (`configuracao/mapa.ts`).
 */
export interface PropriedadesMapa {
  /** Nome do mapa para o leitor de tela. */
  readonly rotulo: string;
  /** Nome do pino para o leitor de tela (ex.: "Pino da loja"). */
  readonly rotuloPino?: string;
  readonly centro: Coordenadas;
  readonly zoom: number;
  readonly pino?: PinoMapa;
  /** Raio, em metros, do círculo ao redor do centro (F84). */
  readonly circuloMetros?: number;
  /** Com o círculo, liga a alça na borda dele: avisa o raio, em metros, durante o arraste e a cada passo das setas. */
  readonly aoMudarCirculo?: (metros: number) => void;
  /** Texto sobre o mapa (ex.: "Arraste o pino até a loja."), anunciado pelo leitor de tela. */
  readonly aviso?: string;
  /** Chamado ao soltar o pino, com o mouse, o toque ou as setas do teclado. */
  readonly aoMoverPino?: (coordenadas: Coordenadas) => void;
  /**
   * Liga o toque no mapa, para pôr ou levar o pino sem arrastar: avisa onde o toque caiu; pelo teclado, Enter com o
   * foco no mapa avisa o centro da vista.
   */
  readonly aoTocarMapa?: (coordenadas: Coordenadas) => void;
}

/** O que o adaptador do provedor recebe: tudo, menos o aviso, que é da moldura do mapa. */
export type PropriedadesAdaptadorMapa = Omit<PropriedadesMapa, 'aviso'>;
