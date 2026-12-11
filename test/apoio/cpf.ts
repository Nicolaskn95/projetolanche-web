/** CPF fictício com dígitos verificadores válidos, gerado aqui a partir de nove dígitos (nunca de uma pessoa real). */
export function gerarCpfValido(base = '123456780'): string {
  const digito = (digitos: string): string => {
    const soma = [...digitos].reduce((acumulado, d, indice) => acumulado + Number(d) * (digitos.length + 1 - indice), 0);
    const resto = (soma * 10) % 11;
    return String(resto === 10 ? 0 : resto);
  };
  const primeiro = digito(base);
  return `${base}${primeiro}${digito(base + primeiro)}`;
}
