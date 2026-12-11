import type { ConexaoProvedorPix, ConfiguracaoPixPlataforma } from '@/contratos';

/** Estado do OAuth no formato do contrato (43 caracteres base64url). */
export const ESTADO_OAUTH = 'aB3-cD4eF5gH6iJ7kL8mN9oP0qR1sT2uV3wX4yZ_Q9r';
export const CODIGO_OAUTH = 'TG-6543210abc';
export const URL_AUTORIZACAO = 'https://auth.mercadopago.com.br/authorization?client_id=1&state=x';

export const conexaoDesconectada: ConexaoProvedorPix = {
  situacao: 'desconectado',
  provedor: null,
  conectadoEm: null,
};

export const conexaoConectada: ConexaoProvedorPix = {
  situacao: 'conectado',
  provedor: 'mercado_pago',
  conectadoEm: '2026-11-20T17:30:00.000Z',
};

export const conexaoReconectar: ConexaoProvedorPix = { ...conexaoConectada, situacao: 'reconectar' };

/** Definição de PIX da plataforma (seção 1.1, E6-11 (a)). */
export const pixPlataformaLigado: ConfiguracaoPixPlataforma = { ativo: true, provedor: 'mercado_pago' };
export const pixPlataformaDesligado: ConfiguracaoPixPlataforma = { ativo: false, provedor: 'mercado_pago' };

/** O mesmo, com o PagBank como provedor (pós-lançamento, S5-7). */
export const pixPlataformaPagBank: ConfiguracaoPixPlataforma = { ativo: true, provedor: 'pagbank' };
export const conexaoConectadaPagBank: ConexaoProvedorPix = { ...conexaoConectada, provedor: 'pagbank' };
export const conexaoReconectarPagBank: ConexaoProvedorPix = { ...conexaoConectadaPagBank, situacao: 'reconectar' };
