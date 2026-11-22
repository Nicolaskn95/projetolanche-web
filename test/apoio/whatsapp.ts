import type { CargaWhatsappAtualizado, ConexaoWhatsapp } from '@/contratos';

export const CODIGO_QR = '2@AbCdEfGhIjKlMnOp,qrDaEvolution==';
export const CODIGO_QR_NOVO = '2@ZyXwVuTsRqPoNmLk,qrNovoDaEvolution==';

export const whatsappDesconectado: ConexaoWhatsapp = {
  situacao: 'desconectado',
  numero: null,
  conectadoEm: null,
  caiuEm: null,
};

export const whatsappConectando: ConexaoWhatsapp = { ...whatsappDesconectado, situacao: 'conectando' };

export const whatsappConectado: ConexaoWhatsapp = {
  situacao: 'conectado',
  numero: '5511987654321',
  conectadoEm: '2026-11-20T17:30:00.000Z',
  caiuEm: null,
};

/** Depois de uma queda: desconectado, com o último número e o instante em que caiu. */
export const whatsappCaido: ConexaoWhatsapp = {
  situacao: 'desconectado',
  numero: '5511987654321',
  conectadoEm: null,
  caiuEm: '2026-11-21T14:30:00.000Z',
};

export function cargaWhatsapp(conexao: ConexaoWhatsapp, codigoQr: string | null): CargaWhatsappAtualizado {
  return { conexao, codigoQr };
}
