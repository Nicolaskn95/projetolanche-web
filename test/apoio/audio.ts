/*
 * Web Audio falsa: o jsdom não tem `AudioContext`. Cada contexto criado fica em `criados` e
 * guarda cada som que o alerta tocaria: a frequência, quando começa e acaba, e o volume.
 */

interface Som {
  frequencia: number;
  inicio?: number;
  fim?: number;
  /** Cada mudança de volume do som: [valor, instante]. */
  volume: (readonly [number, number])[];
}

export class ContextoAudioFalso {
  static readonly criados: ContextoAudioFalso[] = [];

  currentTime = 0;
  readonly destination = { nome: 'alto-falante' };
  /** Quantas vezes `resume` foi chamado (o navegador só libera o som num gesto). */
  retomadas = 0;
  readonly sons: Som[] = [];

  constructor() {
    ContextoAudioFalso.criados.push(this);
  }

  resume() {
    this.retomadas += 1;
    return Promise.resolve();
  }

  createGain() {
    const volume: Som['volume'] = [];
    const { destination } = this;
    return {
      volume,
      gain: {
        setValueAtTime: (valor: number, instante: number) => volume.push([valor, instante]),
        exponentialRampToValueAtTime: (valor: number, instante: number) => volume.push([valor, instante]),
      },
      connect(destino: unknown) {
        if (destino !== destination) {
          throw new Error('O volume do alerta precisa ir para o alto-falante.');
        }
      },
    };
  }

  createOscillator() {
    const som: Som = { frequencia: 0, volume: [] };
    this.sons.push(som);
    return {
      frequency: {
        set value(valor: number) {
          som.frequencia = valor;
        },
      },
      connect(ganho: ReturnType<ContextoAudioFalso['createGain']>) {
        som.volume = ganho.volume;
        return ganho;
      },
      start(instante: number) {
        som.inicio = instante;
      },
      stop(instante: number) {
        som.fim = instante;
      },
    };
  }
}

/** O último contexto de áudio criado; falha se nenhum foi. */
export function ultimoContextoAudio(): ContextoAudioFalso {
  const contexto = ContextoAudioFalso.criados.at(-1);
  if (!contexto) {
    throw new Error('Nenhum contexto de áudio foi criado.');
  }
  return contexto;
}
