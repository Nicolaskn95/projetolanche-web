/*
 * O alerta de pedido novo do Kanban (RF09), gerado com a Web Audio API, sem arquivo de áudio
 * (seção 3.8): dois bipes curtos, o segundo mais agudo, fáceis de ouvir no barulho da cozinha.
 * O navegador só toca som depois de um gesto do usuário; por isso o áudio só nasce em `ativar`.
 */

/** Duração de cada bipe, em segundos. */
const DURACAO_BIPE = 0.125;
const VOLUME = 0.3;
/** O volume final do bipe: a rampa exponencial não chega a zero. */
const VOLUME_FINAL = 0.001;
/** Cada bipe: a nota (Hz) e quando começa, em segundos depois do primeiro. */
const BIPES = [
  { frequencia: 880, atraso: 0 },
  { frequencia: 1320, atraso: 0.25 },
] as const;

export interface AlertaSonoro {
  /** Libera o som. Chamada num gesto do usuário (toque, clique ou tecla); repetir não faz mal. */
  ativar(): void;
  /** Toca o alerta uma vez; antes de `ativar`, não faz nada. */
  tocar(): void;
}

function bipe(contexto: AudioContext, frequencia: number, inicio: number) {
  const fim = inicio + DURACAO_BIPE;
  const oscilador = contexto.createOscillator();
  const ganho = contexto.createGain();
  oscilador.frequency.value = frequencia;
  ganho.gain.setValueAtTime(VOLUME, inicio);
  ganho.gain.exponentialRampToValueAtTime(VOLUME_FINAL, fim);
  oscilador.connect(ganho).connect(contexto.destination);
  oscilador.start(inicio);
  oscilador.stop(fim);
}

export function criarAlertaSonoro(): AlertaSonoro {
  let contexto: AudioContext | undefined;
  return {
    ativar() {
      contexto ??= new AudioContext();
      void contexto.resume();
    },
    tocar() {
      if (contexto === undefined) {
        return;
      }
      for (const { frequencia, atraso } of BIPES) {
        bipe(contexto, frequencia, contexto.currentTime + atraso);
      }
    },
  };
}
