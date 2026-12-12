import { useEffect } from 'react';

import type { Coordenadas } from '@/contratos';
import type { PropriedadesMapa } from '@/componentes/mapa/propriedades-mapa';

/** Onde o pino "cai" quando um teste aperta "Soltar o pino": um ponto público, nunca a localização de alguém. */
export const PONTO_SOLTO_NO_TESTE: Coordenadas = { latitude: -23.5614, longitude: -46.6558 };

/** Último conjunto de propriedades que as telas passaram ao mapa. */
export const mapaRenderizado: { atual: PropriedadesMapa | null } = { atual: null };

/**
 * Dublê do `Mapa` para os testes de tela: o jsdom não desenha mapas e nenhum teste chama serviço de mapas.
 * Mostra o aviso e, como botão, o pino; "Soltar o pino" entrega `PONTO_SOLTO_NO_TESTE` a `aoMoverPino`.
 */
export function MapaFalso(propriedades: PropriedadesMapa) {
  useEffect(() => {
    mapaRenderizado.atual = propriedades;
  });
  const { rotulo, aviso, pino, circuloMetros, aoMoverPino, aoMudarCirculo, aoTocarMapa } = propriedades;
  return (
    <div role="group" aria-label={rotulo}>
      {aviso !== undefined && <p role="status">{aviso}</p>}
      {pino !== undefined && (
        <p data-testid="pino">
          {pino.coordenadas.latitude},{pino.coordenadas.longitude}
        </p>
      )}
      {circuloMetros !== undefined && <p data-testid="circulo">{circuloMetros}</p>}
      {aoMudarCirculo !== undefined && <p data-testid="alca-do-raio">Alça do raio</p>}
      {pino?.arrastavel === true && (
        <button type="button" onClick={() => aoMoverPino?.(PONTO_SOLTO_NO_TESTE)}>
          Soltar o pino
        </button>
      )}
      {aoTocarMapa !== undefined && (
        <button type="button" onClick={() => aoTocarMapa(PONTO_SOLTO_NO_TESTE)}>
          Tocar no mapa
        </button>
      )}
    </div>
  );
}

/** Arrasta a alça do raio: entrega os metros a `aoMudarCirculo`, como o adaptador faria. */
export function arrastarAlcaDoRaio(metros: number) {
  (mapaRenderizado.atual as PropriedadesMapa).aoMudarCirculo?.(metros);
}
