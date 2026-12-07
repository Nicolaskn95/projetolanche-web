import { describe, expect, it } from 'vitest';

import { criarAlertaSonoro } from '@/tempo-real/alerta-sonoro';

import { ContextoAudioFalso, ultimoContextoAudio } from '../apoio/audio';

/* O alerta de pedido novo (RF09), gerado com a Web Audio API, sem arquivo de áudio (seção 3.8). */

describe('criarAlertaSonoro', () => {
  it('antes de ativado (sem gesto do usuário) não cria o áudio nem toca', () => {
    const alerta = criarAlertaSonoro();

    alerta.tocar();

    expect(ContextoAudioFalso.criados).toHaveLength(0);
  });

  it('ativado, libera o áudio uma vez e não cria outro a cada ativação', () => {
    const alerta = criarAlertaSonoro();

    alerta.ativar();
    alerta.ativar();

    expect(ContextoAudioFalso.criados).toHaveLength(1);
    expect(ultimoContextoAudio().retomadas).toBe(2);
  });

  it('toca dois bipes curtos, o segundo mais agudo, a partir do instante atual', () => {
    const alerta = criarAlertaSonoro();
    alerta.ativar();
    const contexto = ultimoContextoAudio();
    contexto.currentTime = 10;

    alerta.tocar();

    expect(contexto.sons).toEqual([
      { frequencia: 880, inicio: 10, fim: 10.125, volume: [[0.3, 10], [0.001, 10.125]] },
      { frequencia: 1320, inicio: 10.25, fim: 10.375, volume: [[0.3, 10.25], [0.001, 10.375]] },
    ]);
  });

  it('o alerta de cancelamento automático são dois tons descendentes e mais graves que o bipe do pedido novo', () => {
    const alerta = criarAlertaSonoro();
    alerta.ativar();
    const contexto = ultimoContextoAudio();
    contexto.currentTime = 10;

    alerta.tocarCancelamento();

    expect(contexto.sons).toEqual([
      { frequencia: 440, inicio: 10, fim: 10.25, volume: [[0.3, 10], [0.001, 10.25]] },
      { frequencia: 330, inicio: 10.3, fim: 10.55, volume: [[0.3, 10.3], [0.001, 10.55]] },
    ]);
  });

  it('antes de ativado, o alerta de cancelamento não cria o áudio nem toca', () => {
    criarAlertaSonoro().tocarCancelamento();

    expect(ContextoAudioFalso.criados).toHaveLength(0);
  });
});
