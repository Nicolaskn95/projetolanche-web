// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { lerAmbiente, mediana, PERFIL_SLOW_4G, resumir } from './medicao';

const BASE = {
  URL_AMBIENTE_MEDICAO: 'https://medicao.exemplo.test',
  SLUG_LOJA_MEDICAO: 'lanche-teste',
  DOMINIOS_PRODUCAO: 'meucardapio.example,outro.example',
};

describe('perfil Slow 4G (secao 12.12)', () => {
  it('usa 150 ms, 1,6 Mbps de descida, 750 kbps de subida e CPU 4x mais lenta', () => {
    expect(PERFIL_SLOW_4G).toEqual({
      latenciaMs: 150,
      descidaBytesPorSegundo: 200_000,
      subidaBytesPorSegundo: 93_750,
      fatorCpu: 4,
    });
  });
});

describe('lerAmbiente', () => {
  it('devolve a URL da loja com o slug', () => {
    expect(lerAmbiente(BASE)).toEqual({ urlLoja: 'https://medicao.exemplo.test/lanche-teste' });
  });

  it('aceita barra no fim do endereco', () => {
    expect(lerAmbiente({ ...BASE, URL_AMBIENTE_MEDICAO: 'https://medicao.exemplo.test/' }).urlLoja).toBe(
      'https://medicao.exemplo.test/lanche-teste',
    );
  });

  it.each(['URL_AMBIENTE_MEDICAO', 'SLUG_LOJA_MEDICAO', 'DOMINIOS_PRODUCAO'])('recusa sem %s', (nome) => {
    expect(() => lerAmbiente({ ...BASE, [nome]: '' })).toThrow(nome);
    expect(() => lerAmbiente({ ...BASE, [nome]: undefined })).toThrow(nome);
  });

  it('recusa endereco que nao e uma URL http(s)', () => {
    expect(() => lerAmbiente({ ...BASE, URL_AMBIENTE_MEDICAO: 'medicao.exemplo.test' })).toThrow(/URL_AMBIENTE_MEDICAO/);
    expect(() => lerAmbiente({ ...BASE, URL_AMBIENTE_MEDICAO: 'ftp://medicao.exemplo.test' })).toThrow(/URL_AMBIENTE_MEDICAO/);
  });

  it('recusa slug com barra ou caracteres fora de letras, numeros e hifen', () => {
    expect(() => lerAmbiente({ ...BASE, SLUG_LOJA_MEDICAO: 'a/b' })).toThrow(/SLUG_LOJA_MEDICAO/);
    expect(() => lerAmbiente({ ...BASE, SLUG_LOJA_MEDICAO: 'A b' })).toThrow(/SLUG_LOJA_MEDICAO/);
  });

  it('recusa o dominio de producao e seus subdominios', () => {
    for (const host of ['meucardapio.example', 'www.meucardapio.example', 'OUTRO.example']) {
      expect(() => lerAmbiente({ ...BASE, URL_AMBIENTE_MEDICAO: `https://${host}` })).toThrow(/producao/);
    }
  });

  it('nao confunde dominio parecido com o de producao', () => {
    expect(() => lerAmbiente({ ...BASE, URL_AMBIENTE_MEDICAO: 'https://xmeucardapio.example' })).not.toThrow();
  });

  it('ignora espacos na lista de dominios de producao', () => {
    const env = { ...BASE, DOMINIOS_PRODUCAO: ' a.example , meucardapio.example ' };
    expect(() => lerAmbiente({ ...env, URL_AMBIENTE_MEDICAO: 'https://meucardapio.example' })).toThrow(/producao/);
  });
});

describe('mediana e resumo', () => {
  it('mediana de quantidade impar e par', () => {
    expect(mediana([3, 1, 2])).toBe(2);
    expect(mediana([4, 1, 3, 2])).toBe(2.5);
  });

  it('resume com mediana, maior, veredito e o tempo do carregamento de aquecimento fora da conta', () => {
    const r = resumir(5000, [1000, 3000, 2000, 2400, 2600]);
    expect(r).toMatchObject({ aquecimentoMs: 5000, medicoesMs: [1000, 3000, 2000, 2400, 2600], medianaMs: 2400, maiorMs: 3000, aprovado: true });
  });

  it('reprova com mediana acima de 2,5 s e aprova exatamente em 2,5 s', () => {
    expect(resumir(0, [2501, 2501, 2501]).aprovado).toBe(false);
    expect(resumir(0, [2500, 2500, 2500]).aprovado).toBe(true);
  });
});
