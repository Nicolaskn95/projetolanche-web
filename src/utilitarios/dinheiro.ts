/*
 * Dinheiro na tela. A API trabalha em centavos inteiros (`centavosSchema`); o lojista lê e
 * digita em reais, com vírgula. Aqui só se formata e se converte: o valor oficial é o da API.
 */

const REAIS = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Centavos para ler, como "R$ 4,50". */
export function formatarCentavos(centavos: number): string {
  return REAIS.format(centavos / 100);
}

/** Centavos no formato do campo de preço, sem símbolo nem milhar, como "4,50". */
export function centavosEmTextoReais(centavos: number): string {
  return `${Math.trunc(centavos / 100)},${String(centavos % 100).padStart(2, '0')}`;
}

/** Texto do campo de preço (já limpo) em centavos inteiros; vazio é zero. */
export function reaisParaCentavos(texto: string): number {
  const [inteiro, decimais = ''] = texto.split(',');
  return Number(inteiro) * 100 + Number(decimais.padEnd(2, '0'));
}
