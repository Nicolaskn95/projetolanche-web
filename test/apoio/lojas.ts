import type { AtualizarDadosLojaEntrada, LojaPainel } from '@/contratos';
import { semanaFechada } from '@/utilitarios/horario';

/** Loja recém-criada, no formato de `lojaPainelSchema`: sem telefone, sem endereço e fechada. */
export const lojaRecemCriada: LojaPainel = {
  id: '65f1a2b3c4d5e6f708192a3c',
  nome: 'Lanche do Zé',
  slug: 'lanche-do-ze',
  logoUrl: null,
  corPrincipal: '#C2410C',
  telefone: null,
  endereco: null,
  horarios: semanaFechada(),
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

/** Loja com dados preenchidos e horários: almoço e noite na sexta, noite que vira a madrugada. */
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
};
