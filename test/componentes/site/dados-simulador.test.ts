import { describe, expect, it } from 'vitest';

import {
  aplicarCorCustomizada,
  CLASSE_POR_COR,
  CONFIGURACAO_INICIAL,
  CORES_PREVIA,
  gerarSlugPrevia,
  ITENS_SIMULADOR,
  nomeExibidoPrevia,
} from '@/componentes/site/dados-simulador';

describe('dados-simulador', () => {
  it('gera slug limpo sem acentos nem caracteres especiais', () => {
    expect(gerarSlugPrevia('Lanche do Zé')).toBe('lanche-do-ze');
    expect(gerarSlugPrevia('  Açaiteria & Burguer 24h!  ')).toBe('acaiteria-burguer-24h');
    expect(gerarSlugPrevia('---')).toBe('sua-loja');
    expect(gerarSlugPrevia('   ')).toBe('sua-loja');
  });

  it('retorna o nome limpo da loja ou o padrão quando vazio', () => {
    expect(nomeExibidoPrevia('  Chapa Quente  ')).toBe('Chapa Quente');
    expect(nomeExibidoPrevia('   ')).toBe('Sua Lanchonete');
  });

  it('mapeia cada cor predefinida para uma classe CSS e fornece itens iniciais', () => {
    expect(CORES_PREVIA).toHaveLength(5);
    for (const cor of CORES_PREVIA) {
      expect(CLASSE_POR_COR[cor.id]).toBe(cor.classeCss);
    }
    expect(CONFIGURACAO_INICIAL.nome).toBe('Lanche do Zé');
    expect(ITENS_SIMULADOR).toHaveLength(3);
  });

  it('aplica cor customizada apenas quando o código hexadecimal é válido', () => {
    const atualizada = aplicarCorCustomizada(CONFIGURACAO_INICIAL, '#228833');
    expect(atualizada.corCustomizada).toBe('#228833');

    const inalterada = aplicarCorCustomizada(CONFIGURACAO_INICIAL, 'azul');
    expect(inalterada).toBe(CONFIGURACAO_INICIAL);
  });
});
