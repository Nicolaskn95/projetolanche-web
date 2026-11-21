import { describe, expect, it } from 'vitest';

import {
  comZonaSalva,
  entradaDaZona,
  nomeDaZona,
  semZona,
  textosDaZona,
} from '@/utilitarios/zonas-entrega';

import { zonaCentro, zonaMooca } from '../apoio/entregas';

describe('zonas de entrega no painel', () => {
  it('mostra a zona com a taxa em reais, como o campo aceita', () => {
    expect(textosDaZona(zonaCentro)).toEqual({ cidade: 'São Paulo', bairro: 'Centro', taxa: '5,00' });
  });

  it('zona nova começa com os campos vazios', () => {
    expect(textosDaZona(undefined)).toEqual({ cidade: '', bairro: '', taxa: '' });
  });

  it('monta a entrada da rota com a taxa em centavos, sem mexer nos nomes', () => {
    expect(entradaDaZona({ cidade: 'são paulo', bairro: ' Centro ', taxa: '4,5' })).toEqual({
      cidade: 'são paulo',
      bairro: ' Centro ',
      taxa: 450,
    });
  });

  it('taxa em branco é entrega grátis', () => {
    expect(entradaDaZona({ cidade: 'a', bairro: 'b', taxa: '' })).toMatchObject({ taxa: 0 });
  });

  it('nomeia a zona pelo bairro e a cidade', () => {
    expect(nomeDaZona(zonaMooca)).toBe('Mooca, São Paulo');
  });

  it('a zona salva troca a de mesmo id no lugar ou entra no fim', () => {
    const editada = { ...zonaCentro, taxa: 900 };
    expect(comZonaSalva({ zonas: [zonaCentro, zonaMooca] }, editada)).toEqual({ zonas: [editada, zonaMooca] });
    expect(comZonaSalva({ zonas: [zonaMooca] }, zonaCentro)).toEqual({ zonas: [zonaMooca, zonaCentro] });
  });

  it('a zona excluída sai da lista', () => {
    expect(semZona({ zonas: [zonaCentro, zonaMooca] }, zonaCentro.id)).toEqual({ zonas: [zonaMooca] });
  });
});
