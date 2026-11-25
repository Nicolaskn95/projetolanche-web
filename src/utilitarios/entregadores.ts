import { somenteDigitos } from './formatar-contato';

/** Dos campos lidos do formulário para a entrada da rota: o WhatsApp vai só com dígitos (RF28). */
export function entradaDoEntregador(campos: Record<string, string>): unknown {
  return { nome: campos.nome, whatsapp: somenteDigitos(campos.whatsapp) };
}
