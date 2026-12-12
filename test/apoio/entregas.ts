import type { ConfiguracaoEntrega, ConsultaCep, ContagemEntregasPeriodo, Entregador, ZonaEntrega } from '@/contratos';

/** Zonas no formato de `zonaEntregaSchema`, na ordem em que a API devolve a lista. */
export const zonaCentro: ZonaEntrega = {
  id: 'a1b2c3d4e5f6a7b8c9d0e1f2',
  cidade: 'São Paulo',
  bairro: 'Centro',
  taxa: 500,
};

export const zonaMooca: ZonaEntrega = {
  id: 'b1b2c3d4e5f6a7b8c9d0e1f2',
  cidade: 'São Paulo',
  bairro: 'Mooca',
  taxa: 0,
};

/*
 * Respostas de `rotaConsultarCep` (consultaCepSchema), uma por situação.
 */

/** CEP do Centro, atendido pela zona `zonaCentro`. */
export const consultaCentroAtendido: Extract<ConsultaCep, { situacao: 'atendido' }> = {
  situacao: 'atendido',
  endereco: { cep: '01001000', logradouro: 'Praça da Sé', bairro: 'Centro', cidade: 'São Paulo', uf: 'SP' },
  zona: zonaCentro,
};

export const consultaNaoAtendido: ConsultaCep = { situacao: 'nao_atendido' };

/** O ViaCEP fora do ar, ou o CEP sem bairro: o cliente escolhe na lista (RF16). */
export const consultaEscolherBairro: ConsultaCep = { situacao: 'escolher_bairro' };

/** Entregadores no formato de `entregadorSchema`, na ordem de cadastro. */
export const entregadorJoao: Entregador = {
  id: 'c1b2c3d4e5f6a7b8c9d0e1f2',
  nome: 'João Motoboy',
  whatsapp: '11987654321',
  ativo: true,
};

export const entregadorPedro: Entregador = {
  id: 'd1b2c3d4e5f6a7b8c9d0e1f2',
  nome: 'Pedro Veloz',
  whatsapp: '1134567890',
  ativo: false,
};

/** Resposta de `rotaContarEntregasPorEntregador` (contagemEntregasPeriodoSchema) para o dia 24/11. */
export const contagemNoPeriodo: ContagemEntregasPeriodo = {
  dataInicio: '2026-11-24',
  dataFim: '2026-11-24',
  entregadores: [
    { entregadorId: entregadorJoao.id, nome: 'João Motoboy', ativo: true, entregasConcluidas: 7 },
    { entregadorId: entregadorPedro.id, nome: 'Pedro Veloz', ativo: false, entregasConcluidas: 0 },
  ],
};

/** Ponto público (Praça da Sé), nunca a localização de uma pessoa. */
export const pontoLojaDeTeste = { latitude: -23.5503, longitude: -46.6339 };

/** Configuração de entrega (configuracaoEntregaSchema) no modo bairro, sem ponto nem faixas. */
export const configuracaoBairroVazia: ConfiguracaoEntrega = {
  modoEntrega: 'bairro',
  pontoLoja: null,
  faixas: [],
  raioMetros: null,
};

/** Modo raio com três faixas: até 2 km, até 5 km e até 8 km. */
export const configuracaoRaioTresFaixas: ConfiguracaoEntrega = {
  modoEntrega: 'raio',
  pontoLoja: pontoLojaDeTeste,
  faixas: [
    { tetoMetros: 2000, taxa: 300 },
    { tetoMetros: 5000, taxa: 500 },
    { tetoMetros: 8000, taxa: 800 },
  ],
  raioMetros: 8000,
};

/** Endereço da Praça da Sé no formato de `enderecoPorLocalizacaoSchema` (lugar público, nunca de uma pessoa). */
export const enderecoDaSe = {
  cep: '01001000',
  logradouro: 'Praça da Sé',
  numero: null,
  bairro: 'Sé',
  cidade: 'São Paulo',
  uf: 'SP',
} as const;
