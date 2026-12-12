import type { Coordenadas } from '@/contratos';

/** Por que não há posição: sem recurso no aparelho, permissão negada, tempo esgotado. Nunca leva coordenadas. */
export class SemPosicaoDoAparelho extends Error {}

const TEMPO_MAXIMO_MS = 15_000;

/**
 * A posição do aparelho, pedida só quando o cliente toca "Usar minha localização" (p5, S6-12). O navegador
 * pergunta a permissão; negada ou sem resposta, a promessa é recusada e o cliente segue pelo CEP.
 */
export function posicaoDoAparelho(): Promise<Coordenadas> {
  return new Promise((resolver, recusar) => {
    if (!('geolocation' in navigator)) {
      recusar(new SemPosicaoDoAparelho());
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolver({ latitude: coords.latitude, longitude: coords.longitude }),
      () => recusar(new SemPosicaoDoAparelho()),
      { enableHighAccuracy: true, timeout: TEMPO_MAXIMO_MS, maximumAge: 0 },
    );
  });
}
