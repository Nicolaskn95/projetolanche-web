/*
 * Máscaras dos campos digitados (item 10 da rc.3). Cada função recebe o que a pessoa digitou ou colou
 * e devolve o texto da tela; o que vai para a API é sempre derivado dele (só dígitos, centavos inteiros).
 */
import { SEM_NUMERO } from '@/contratos';

import { centavosEmTextoReais, reaisParaCentavos } from './dinheiro';
import { somenteDigitos } from './formatar-contato';

const DIGITOS_TELEFONE = 11;
const DIGITOS_CEP = 8;
const DIGITOS_CPF = 11;
const DIGITOS_DINHEIRO = 8;
const DIGITOS_NUMERO = 10;

/** Colado com o código do país (`+55`), tira o 55: só vale com 12 ou 13 dígitos, senão é o DDD 55. */
function semCodigoDoPais(digitos: string): string {
  return /^55\d{10,11}$/.test(digitos) ? digitos.slice(2) : digitos;
}

/** `(11) 98765-4321` ou `(11) 3456-7890`, aos poucos, enquanto se digita. */
export function mascararTelefone(texto: string): string {
  const digitos = semCodigoDoPais(somenteDigitos(texto)).slice(0, DIGITOS_TELEFONE);
  const ddd = digitos.slice(0, 2);
  const resto = digitos.slice(2);
  if (resto === '') {
    return digitos === '' ? '' : `(${ddd}`;
  }
  const corte = digitos.length === DIGITOS_TELEFONE ? 5 : 4;
  return resto.length <= corte ? `(${ddd}) ${resto}` : `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}

/** `00000-000`, aos poucos. */
export function mascararCep(texto: string): string {
  const digitos = somenteDigitos(texto).slice(0, DIGITOS_CEP);
  return digitos.length <= 5 ? digitos : `${digitos.slice(0, 5)}-${digitos.slice(5)}`;
}

/** `000.000.000-00`, aos poucos. */
export function mascararCpf(texto: string): string {
  const digitos = somenteDigitos(texto).slice(0, DIGITOS_CPF);
  const grupos = [digitos.slice(0, 3), digitos.slice(3, 6), digitos.slice(6, 9)].filter((grupo) => grupo !== '');
  const resto = digitos.slice(9);
  return grupos.join('.') + (resto === '' ? '' : `-${resto}`);
}

/** `R$ 1.234,56` para centavos inteiros. */
function formatarMascaraDinheiro(centavos: number): string {
  const reais = Math.trunc(centavos / 100).toLocaleString('pt-BR');
  return `R$ ${reais},${String(centavos % 100).padStart(2, '0')}`;
}

/** `R$ 0,00`, digitado da direita para a esquerda: os dígitos do texto são os centavos. Sem dígito, volta a `R$ 0,00`. */
export function mascararDinheiro(texto: string): string {
  return formatarMascaraDinheiro(Number(somenteDigitos(texto).slice(0, DIGITOS_DINHEIRO)));
}

/** Centavos inteiros do que o campo mostra; vazio é zero. */
export function centavosDaMascara(texto: string): number {
  return Number(somenteDigitos(texto));
}

/** O campo de dinheiro entrega ao formulário o texto de reais (`12,34`) que o resto da tela já usa. */
export function textoReaisDaMascara(texto: string): string {
  return texto === '' ? '' : centavosEmTextoReais(centavosDaMascara(texto));
}

/** O inverso: o texto de reais do formulário (`12,34`) como o campo o mostra. */
export function mascaraDoTextoReais(textoReais: string): string {
  return textoReais === '' ? '' : formatarMascaraDinheiro(reaisParaCentavos(textoReais));
}

/**
 * Onde fica o cursor depois de reformatar: logo após o n-ésimo dígito, para que digitar e apagar no
 * meio do texto não jogue o cursor para o fim.
 */
export function posicaoAposDigitos(texto: string, quantidade: number): number {
  if (quantidade <= 0) {
    return 0;
  }
  let vistos = 0;
  for (let indice = 0; indice < texto.length; indice += 1) {
    vistos += /\d/.test(texto[indice]) ? 1 : 0;
    if (vistos === quantidade) {
      return indice + 1;
    }
  }
  return texto.length;
}

/** Número do endereço digitado: só dígitos, até 10. */
export function somenteDigitosDoNumero(texto: string): string {
  return somenteDigitos(texto).slice(0, DIGITOS_NUMERO);
}

/**
 * Número gravado antes da rc.3 ou já no formato novo: dígitos e `S/N` ficam como estão; texto livre
 * (`12-B`, `sem número`) volta vazio para a pessoa corrigir.
 */
export function numeroEnderecoGravado(numero: string): string {
  return numero === SEM_NUMERO || /^\d{1,10}$/.test(numero) ? numero : '';
}
