import type { ConsultaCep, ZonaEntrega } from '@/contratos';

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
