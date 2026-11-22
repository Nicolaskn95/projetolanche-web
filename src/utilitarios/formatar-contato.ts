/** Só os dígitos do texto: é assim que telefone e CEP vão para a API. */
export function somenteDigitos(texto: string): string {
  return texto.replace(/\D/g, '');
}

/** Reescreve o texto pelo modelo se ele seguir o padrão; senão devolve como está. */
function formatarPorPadrao(texto: string, padrao: RegExp, modelo: string): string {
  return padrao.test(texto) ? texto.replace(padrao, modelo) : texto;
}

/**
 * Telefone de 10 ou 11 dígitos (DDD + número) no formato de leitura: `(11) 98765-4321` ou
 * `(11) 3456-7890`. Qualquer outro texto volta como está.
 */
export function formatarTelefone(digitos: string): string {
  return formatarPorPadrao(digitos, /^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');
}

/** CEP de 8 dígitos no formato `01310-100`. Qualquer outro texto volta como está. */
export function formatarCep(digitos: string): string {
  return formatarPorPadrao(digitos, /^(\d{5})(\d{3})$/, '$1-$2');
}

/** Número conectado no WhatsApp (`5511987654321`, com o código do país) como `(11) 98765-4321` (RF30). */
export function formatarNumeroWhatsapp(numero: string): string {
  return formatarTelefone(numero.replace(/^55(?=\d{10,11}$)/, ''));
}
