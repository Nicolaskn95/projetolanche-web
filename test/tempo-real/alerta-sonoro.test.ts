import { describe, expect, it } from 'vitest';

import { criarAlertaSonoro, NOMES_DOS_SONS } from '@/tempo-real/alerta-sonoro';

import { ContextoAudioFalso, ultimoContextoAudio } from '../apoio/audio';

/* O alerta de pedido novo (RF09), gerado com a Web Audio API, sem arquivo de áudio (seção 3.8). */

describe('criarAlertaSonoro', () => {
  it('antes de ativado (sem gesto do usuário) não cria o áudio nem toca', () => {
    const alerta = criarAlertaSonoro();

    alerta.tocar('bipe');

    expect(ContextoAudioFalso.criados).toHaveLength(0);
  });

  it('ativado, libera o áudio uma vez e não cria outro a cada ativação', () => {
    const alerta = criarAlertaSonoro();

    alerta.ativar();
    alerta.ativar();

    expect(ContextoAudioFalso.criados).toHaveLength(1);
    expect(ultimoContextoAudio().retomadas).toBe(2);
  });

  it('o bipe são dois bipes curtos, o segundo mais agudo, a partir do instante atual', () => {
    const alerta = criarAlertaSonoro();
    alerta.ativar();
    const contexto = ultimoContextoAudio();
    contexto.currentTime = 10;

    alerta.tocar('bipe');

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

  it('a campainha são quatro toques rápidos e iguais, e o sino uma batida com o harmônico juntos e decaindo em 0,9 s', () => {
    const alerta = criarAlertaSonoro();
    alerta.ativar();
    const contexto = ultimoContextoAudio();
    contexto.currentTime = 10;

    alerta.tocar('campainha');
    const arredondar = (valor: number | undefined) => Math.round((valor as number) * 100) / 100;
    expect(contexto.sons.map(({ frequencia, inicio, fim }) => [frequencia, arredondar(inicio), arredondar(fim)])).toEqual([
      [1050, 10, 10.06],
      [1050, 10.1, 10.16],
      [1050, 10.2, 10.26],
      [1050, 10.3, 10.36],
    ]);

    contexto.sons.length = 0;
    alerta.tocar('sino');
    expect(contexto.sons).toEqual([
      { frequencia: 1320, inicio: 10, fim: 10.9, volume: [[0.3, 10], [0.001, 10.9]] },
      { frequencia: 2640, inicio: 10, fim: 10.9, volume: [[0.3, 10], [0.001, 10.9]] },
    ]);
  });

  it.each(NOMES_DOS_SONS)('o %s é agudo, não desce de tom, dura até 1 s e difere do cancelamento (RF38)', (nome) => {
    const alerta = criarAlertaSonoro();
    alerta.ativar();
    const contexto = ultimoContextoAudio();

    alerta.tocar(nome);

    const frequencias = contexto.sons.map(({ frequencia }) => frequencia);
    expect(Math.min(...frequencias)).toBeGreaterThan(440);
    expect(frequencias).toEqual([...frequencias].sort((a, b) => a - b));
    expect(Math.max(...contexto.sons.map(({ fim }) => fim as number))).toBeLessThanOrEqual(1);
  });

  it('os três sons são diferentes entre si', () => {
    const desenho = (nome: (typeof NOMES_DOS_SONS)[number]) => {
      const alerta = criarAlertaSonoro();
      alerta.ativar();
      alerta.tocar(nome);
      return JSON.stringify(ultimoContextoAudio().sons);
    };

    expect(new Set(NOMES_DOS_SONS.map(desenho)).size).toBe(3);
  });
});
