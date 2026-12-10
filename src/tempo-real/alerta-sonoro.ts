/*
 * O alerta de pedido novo do Kanban (RF09), gerado com a Web Audio API, sem arquivo de áudio
 * (seção 3.8): três sons à escolha (o bipe, a campainha e o sino), fáceis de ouvir no barulho da cozinha.
 * O navegador só toca som depois de um gesto do usuário; por isso o áudio só nasce em `ativar`.
 */

const VOLUME = 0.3;
/** O volume final do bipe: a rampa exponencial não chega a zero. */
const VOLUME_FINAL = 0.001;

/** Cada som: a nota (Hz), quando começa (segundos depois do primeiro) e quanto dura (segundos). */
interface Som {
  readonly frequencia: number;
  readonly atraso: number;
  readonly duracao: number;
}

/** Os três sons de pedido novo (R4-19, S4-21), todos agudos e sem descer de tom, para não se confundir com o do cancelamento. */
export const NOMES_DOS_SONS = ['bipe', 'campainha', 'sino'] as const;
export type NomeSom = (typeof NOMES_DOS_SONS)[number];

const SONS_DO_PEDIDO_NOVO: Readonly<Record<NomeSom, readonly Som[]>> = {
  /** Dois bipes curtos, o segundo mais agudo (o som de sempre). */
  bipe: [
    { frequencia: 880, atraso: 0, duracao: 0.125 },
    { frequencia: 1320, atraso: 0.25, duracao: 0.125 },
  ],
  /** Quatro toques rápidos, como um "trim". */
  campainha: [0, 0.1, 0.2, 0.3].map((atraso) => ({ frequencia: 1050, atraso, duracao: 0.06 })),
  /** Uma batida com o harmônico soando junto, que decai devagar. */
  sino: [
    { frequencia: 1320, atraso: 0, duracao: 0.9 },
    { frequencia: 2640, atraso: 0, duracao: 0.9 },
  ],
};

/** Cancelamento automático (RF38): dois tons mais graves e longos, o segundo mais baixo. */
const TONS_DO_CANCELAMENTO: readonly Som[] = [
  { frequencia: 440, atraso: 0, duracao: 0.25 },
  { frequencia: 330, atraso: 0.3, duracao: 0.25 },
];

export interface AlertaSonoro {
  /** Libera o som. Chamada num gesto do usuário (toque, clique ou tecla); repetir não faz mal. */
  ativar(): void;
  /** Toca o som de pedido novo escolhido uma vez; antes de `ativar`, não faz nada. */
  tocar(som: NomeSom): void;
  /** Toca o alerta próprio do cancelamento automático (RF38) uma vez; antes de `ativar`, não faz nada. */
  tocarCancelamento(): void;
}

function tocarSom(contexto: AudioContext, { frequencia, atraso, duracao }: Som) {
  const inicio = contexto.currentTime + atraso;
  const fim = inicio + duracao;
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
  function tocarSons(sons: readonly Som[]) {
    if (contexto !== undefined) {
      const contextoAtivo = contexto;
      sons.forEach((som) => tocarSom(contextoAtivo, som));
    }
  }
  return {
    ativar() {
      contexto ??= new AudioContext();
      void contexto.resume();
    },
    tocar(som) {
      tocarSons(SONS_DO_PEDIDO_NOVO[som]);
    },
    tocarCancelamento() {
      tocarSons(TONS_DO_CANCELAMENTO);
    },
  };
}
