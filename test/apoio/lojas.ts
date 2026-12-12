import type { AtualizarDadosLojaEntrada, LojaPainel } from '@/contratos';
import { semanaFechada } from '@/utilitarios/horario';

/**
 * Loja recém-criada, no formato de `lojaPainelSchema`: sem telefone, sem endereço, fechada,
 * sem pausa, sem pedido mínimo e sem tempos estimados.
 */
export const lojaRecemCriada: LojaPainel = {
  id: '65f1a2b3c4d5e6f708192a3c',
  nome: 'Lanche do Zé',
  slug: 'lanche-do-ze',
  logoUrl: null,
  corPrincipal: '#C2410C',
  padraoFundo: 'nenhum',
  estiloCabecalho: 'toldo',
  capaUrl: null,
  telefone: null,
  endereco: null,
  horarios: semanaFechada(),
  pausada: false,
  pedidoMinimo: 0,
  tempoEstimadoEntregaMinutos: null,
  tempoEstimadoRetiradaMinutos: null,
  prazoAceiteMinutos: 15,
  faixasAceite: { percentualAmarelo: 20, percentualVermelho: 40 },
  modoEntrega: 'bairro',
  pontoLoja: null,
};

export const entradaDadosLoja: AtualizarDadosLojaEntrada = {
  nome: 'Lanche do Zé',
  telefone: '11987654321',
  endereco: {
    cep: '01310100',
    logradouro: 'Avenida Paulista',
    numero: '1000',
    complemento: null,
    bairro: 'Bela Vista',
    cidade: 'São Paulo',
    uf: 'SP',
  },
};

/**
 * Loja com dados preenchidos e horários (almoço e noite na sexta, noite que vira a madrugada),
 * pedido mínimo de R$ 20,00 e os dois tempos estimados.
 */
export const lojaPreenchida: LojaPainel = {
  ...lojaRecemCriada,
  ...entradaDadosLoja,
  endereco: { ...entradaDadosLoja.endereco, complemento: 'Loja 2' },
  horarios: {
    ...semanaFechada(),
    terca: [{ abertura: '18:00', fechamento: '23:00' }],
    sexta: [
      { abertura: '11:00', fechamento: '14:00' },
      { abertura: '18:00', fechamento: '02:00' },
    ],
  },
  pedidoMinimo: 2000,
  tempoEstimadoEntregaMinutos: 45,
  tempoEstimadoRetiradaMinutos: 20,
};
