import type { RespostaErro, SaudeSaida } from '@/contratos';

/** Dados simulados no formato de `saudeSaidaSchema`. */
export const saudeOperante: SaudeSaida = {
  situacao: 'operante',
  componentes: {
    aplicacao: { situacao: 'operante' },
    mongodb: { situacao: 'operante' },
    redis: { situacao: 'operante' },
  },
  verificadoEm: '2026-11-14T12:00:00.000Z',
};

export const saudeComRedisInoperante: SaudeSaida = {
  ...saudeOperante,
  situacao: 'inoperante',
  componentes: { ...saudeOperante.componentes, redis: { situacao: 'inoperante' } },
};

/** Dados simulados no formato de `respostaErroSchema`. */
export const erroInterno: RespostaErro = {
  codigo: 'ERRO_INTERNO',
  mensagem: 'Algo deu errado. Tente de novo em instantes.',
  detalhes: [],
};
