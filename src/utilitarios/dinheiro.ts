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

/**
 * O que foi digitado no campo de preço, reduzido ao que ele aceita: dígitos e uma vírgula
 * com até dois decimais. O ponto vale como vírgula. Assim todo texto do campo vira centavos.
 */
export function limparTextoReais(digitado: string): string {
  const [inteiro, ...decimais] = digitado.replaceAll('.', ',').replace(/[^\d,]/gu, '').split(',');
  return decimais.length === 0 ? inteiro : `${inteiro},${decimais.join('').slice(0, 2)}`;
}

/** Texto do campo de preço (já limpo) em centavos inteiros; vazio é zero. */
export function reaisParaCentavos(texto: string): number {
  const [inteiro, decimais = ''] = texto.split(',');
  return Number(inteiro) * 100 + Number(decimais.padEnd(2, '0'));
}
