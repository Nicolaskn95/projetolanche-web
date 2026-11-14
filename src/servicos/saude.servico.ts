import {
  rotaConsultarSaude,
  type SaudeSaida,
  saudeSaidaSchema,
  STATUS_HTTP_SAUDE_INOPERANTE,
} from '@/contratos';

import { enviar, erroDaResposta, validarCorpo } from './api/cliente-http';

/** A rota de saúde responde com o corpo de saúde tanto no 200 quanto no 503. */
const STATUS_COM_CORPO_DE_SAUDE: readonly number[] = [
  rotaConsultarSaude.saida.status,
  STATUS_HTTP_SAUDE_INOPERANTE,
];

/** `GET /api/saude`: situação da aplicação, do MongoDB e do Redis. */
export async function consultarSaude(): Promise<SaudeSaida> {
  const resposta = await enviar(rotaConsultarSaude);
  if (STATUS_COM_CORPO_DE_SAUDE.includes(resposta.status)) {
    return validarCorpo(saudeSaidaSchema, resposta);
  }
  throw erroDaResposta(resposta);
}
