import { describe, expect, it } from 'vitest';

import { entradaDadosLoja } from '../apoio/lojas';
import {
  AVISO_APROXIMADO,
  AVISO_NAO_ENCONTRADO,
  AVISO_PONTO_SERA_APAGADO,
  avisoPontoSeraApagado,
  enderecoMudou,
  mesmoPonto,
  motivoSalvarTravado,
  NOTA_VALE_O_ANTERIOR,
  notasDoMapa,
  VISAO_BRASIL,
  visaoDaLocalizacao,
  visaoInicial,
} from '@/utilitarios/ponto-loja';

const praca = { latitude: -23.5503, longitude: -46.6339 };
const outro = { latitude: -23.56, longitude: -46.65 };
const endereco = entradaDadosLoja.endereco;

describe('visão do mapa', () => {
  it('com o ponto gravado abre nele, de perto, com o pino', () => {
    expect(visaoInicial(praca)).toEqual({ centro: praca, zoom: 17, pino: praca });
  });

  it('sem ponto abre no Brasil, sem pino', () => {
    expect(visaoInicial(null)).toEqual(VISAO_BRASIL);
    expect(VISAO_BRASIL.pino).toBeNull();
  });

  it('endereço encontrado abre o pino nele, sem aviso', () => {
    expect(visaoDaLocalizacao({ situacao: 'encontrado', coordenadas: praca }, outro)).toEqual({
      centro: praca,
      zoom: 17,
      pino: praca,
    });
  });

  it('endereço aproximado abre na região, com o aviso para arrastar o pino', () => {
    expect(visaoDaLocalizacao({ situacao: 'aproximado', coordenadas: praca }, null)).toEqual({
      centro: praca,
      zoom: 14,
      pino: praca,
      aviso: AVISO_APROXIMADO,
    });
    expect(AVISO_APROXIMADO).toBe('Não achamos o endereço exato. Arraste o pino até a porta da loja.');
  });

  it('não encontrado abre no ponto atual, com o aviso', () => {
    expect(visaoDaLocalizacao({ situacao: 'nao_encontrado' }, praca)).toEqual({
      centro: praca,
      zoom: 17,
      pino: praca,
      aviso: AVISO_NAO_ENCONTRADO,
    });
    expect(AVISO_NAO_ENCONTRADO).toBe('Não conseguimos localizar o endereço. Aproxime o mapa e toque onde fica a loja.');
  });

  it('não encontrado e sem ponto abre no Brasil, com o aviso e sem pino', () => {
    expect(visaoDaLocalizacao({ situacao: 'nao_encontrado' }, null)).toEqual({
      ...VISAO_BRASIL,
      aviso: AVISO_NAO_ENCONTRADO,
    });
  });
});

describe('endereço mudou', () => {
  it('igual ao salvo, ou só o complemento diferente, não mudou', () => {
    expect(enderecoMudou(endereco, endereco)).toBe(false);
    expect(enderecoMudou({ ...endereco, complemento: 'Loja 3' }, endereco)).toBe(false);
  });

  it.each(['cep', 'logradouro', 'numero', 'bairro', 'cidade', 'uf'] as const)('%s diferente mudou', (campo) => {
    expect(enderecoMudou({ ...endereco, [campo]: 'X' }, endereco)).toBe(true);
  });

  it('endereço completo sem endereço salvo mudou; incompleto na tela não', () => {
    expect(enderecoMudou(endereco, null)).toBe(true);
    expect(enderecoMudou(null, endereco)).toBe(false);
  });
});

describe('Salvar e avisos pelo modo', () => {
  it('modo raio, endereço mudado e pino não confirmado trava o Salvar com o motivo', () => {
    expect(motivoSalvarTravado('raio', true, false)).toBe('Confirme o pino no mapa para salvar o novo endereço.');
  });

  it.each([
    ['raio', false, false],
    ['raio', true, true],
    ['bairro', true, false],
  ] as const)('%s, mudou=%s, confirmado=%s não trava', (modo, mudou, confirmado) => {
    expect(motivoSalvarTravado(modo, mudou, confirmado)).toBeUndefined();
  });

  it('modo bairro, endereço mudado sem confirmar e com ponto gravado avisa que o ponto será apagado', () => {
    expect(avisoPontoSeraApagado('bairro', true, false, true)).toBe(AVISO_PONTO_SERA_APAGADO);
  });

  it.each([
    ['raio', true, false, true],
    ['bairro', false, false, true],
    ['bairro', true, true, true],
    ['bairro', true, false, false],
  ] as const)('%s, mudou=%s, confirmado=%s, ponto=%s não avisa', (modo, mudou, confirmado, ponto) => {
    expect(avisoPontoSeraApagado(modo, mudou, confirmado, ponto)).toBeUndefined();
  });
});

describe('mesmo ponto', () => {
  it('compara latitude e longitude, e nulos entre si', () => {
    expect(mesmoPonto(praca, { ...praca })).toBe(true);
    expect(mesmoPonto(praca, { ...praca, longitude: praca.longitude + 1 })).toBe(false);
    expect(mesmoPonto(praca, { ...praca, latitude: praca.latitude + 1 })).toBe(false);
    expect(mesmoPonto(null, null)).toBe(true);
    expect(mesmoPonto(praca, null)).toBe(false);
    expect(mesmoPonto(null, praca)).toBe(false);
  });
});

describe('notas do mapa', () => {
  const base = { modo: 'raio', lojaTemEndereco: true, pontoGravado: praca, pino: praca, mudou: false, confirmado: true } as const;

  it('nada mudou: sem notas', () => {
    expect(notasDoMapa(base)).toEqual([]);
  });

  it('endereço mudado ou pino movido: valem o endereço e o pino anteriores', () => {
    expect(notasDoMapa({ ...base, mudou: true })).toEqual([NOTA_VALE_O_ANTERIOR]);
    expect(notasDoMapa({ ...base, pino: outro })).toEqual([NOTA_VALE_O_ANTERIOR]);
  });

  it('loja sem endereço gravado não tem anterior', () => {
    expect(notasDoMapa({ ...base, lojaTemEndereco: false, mudou: true, pontoGravado: null, pino: null })).toEqual([]);
  });

  it('modo bairro com ponto a apagar soma o aviso', () => {
    expect(notasDoMapa({ ...base, modo: 'bairro', mudou: true, confirmado: false })).toEqual([
      NOTA_VALE_O_ANTERIOR,
      AVISO_PONTO_SERA_APAGADO,
    ]);
  });
});
