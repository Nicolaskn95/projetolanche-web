import { describe, expect, it } from 'vitest';

import {
  centavosDaMascara,
  mascararCep,
  mascararCpf,
  mascararDinheiro,
  mascararTelefone,
  posicaoAposDigitos,
  somenteDigitosDoNumero,
  numeroEnderecoGravado,
  textoReaisDaMascara,
  mascaraDoTextoReais,
} from '@/utilitarios/mascaras';

describe('mascararTelefone', () => {
  it.each([
    ['', ''],
    ['1', '(1'],
    ['11', '(11'],
    ['119', '(11) 9'],
    ['119876', '(11) 9876'],
    ['1198765', '(11) 9876-5'],
    ['1134567890', '(11) 3456-7890'],
    ['11987654321', '(11) 98765-4321'],
    ['119876543219999', '(11) 98765-4321'],
  ])('digitado %s vira %s', (digitado, esperado) => {
    expect(mascararTelefone(digitado)).toBe(esperado);
  });

  it('colar com espaços, traços, parênteses e +55 dá o mesmo valor limpo', () => {
    expect(mascararTelefone('+55 (11) 98765-4321')).toBe('(11) 98765-4321');
    expect(mascararTelefone('55 11 3456-7890')).toBe('(11) 3456-7890');
    expect(mascararTelefone('11.98765.4321')).toBe('(11) 98765-4321');
  });

  it('DDD 55 sem código do país continua sendo DDD', () => {
    expect(mascararTelefone('55987654321')).toBe('(55) 98765-4321');
  });

  it('apagar a partir do texto formatado reformata', () => {
    expect(mascararTelefone('(11) 98765-432')).toBe('(11) 9876-5432');
    expect(mascararTelefone('(11) 9876-5432')).toBe('(11) 9876-5432');
    expect(mascararTelefone('(11')).toBe('(11');
    expect(mascararTelefone('(1')).toBe('(1');
  });
});

describe('mascararCep', () => {
  it.each([
    ['', ''],
    ['01310', '01310'],
    ['013101', '01310-1'],
    ['01310100', '01310-100'],
    ['01310-100', '01310-100'],
    [' 01.310-100 99', '01310-100'],
  ])('digitado %s vira %s', (digitado, esperado) => {
    expect(mascararCep(digitado)).toBe(esperado);
  });
});

describe('mascararDinheiro', () => {
  it('digita da direita para a esquerda', () => {
    expect(mascararDinheiro('1')).toBe('R$ 0,01');
    expect(mascararDinheiro('R$ 0,011')).toBe('R$ 0,11');
    expect(mascararDinheiro('R$ 0,111')).toBe('R$ 1,11');
    expect(mascararDinheiro('R$ 1,112')).toBe('R$ 11,12');
    expect(mascararDinheiro('R$ 11,123')).toBe('R$ 111,23');
  });

  it('separa o milhar', () => {
    expect(mascararDinheiro('123456')).toBe('R$ 1.234,56');
  });

  it('colar texto com vírgula, ponto e símbolo usa só os dígitos', () => {
    expect(mascararDinheiro('R$ 12,34')).toBe('R$ 12,34');
  });

  it('apagar até o fim volta para R$ 0,00, nunca fica vazio', () => {
    expect(mascararDinheiro('')).toBe('R$ 0,00');
    expect(mascararDinheiro('R$ ')).toBe('R$ 0,00');
    expect(mascararDinheiro('R$ 0,0')).toBe('R$ 0,00');
    expect(mascararDinheiro('0')).toBe('R$ 0,00');
  });

  it('apagar um dígito de um valor maior recua um passo', () => {
    expect(mascararDinheiro('R$ 12,3')).toBe('R$ 1,23');
  });

  it('limita o tamanho', () => {
    expect(mascararDinheiro('123456789012345')).toBe('R$ 123.456,78');
  });
});

describe('dinheiro em centavos e em texto de reais', () => {
  it('R$ 12,34 vale 1234 centavos', () => {
    expect(centavosDaMascara('R$ 12,34')).toBe(1234);
    expect(centavosDaMascara('')).toBe(0);
    expect(centavosDaMascara('R$ 1.234,56')).toBe(123456);
  });

  it('vai e volta do texto de reais usado pelos formulários', () => {
    expect(textoReaisDaMascara('R$ 12,34')).toBe('12,34');
    expect(textoReaisDaMascara('R$ 0,00')).toBe('0,00');
    expect(textoReaisDaMascara('')).toBe('');
    expect(mascaraDoTextoReais('12,34')).toBe('R$ 12,34');
    expect(mascaraDoTextoReais('0,00')).toBe('R$ 0,00');
    expect(mascaraDoTextoReais('')).toBe('');
    expect(mascaraDoTextoReais('5')).toBe('R$ 5,00');
  });
});

describe('posicaoAposDigitos', () => {
  it('fica logo depois do n-ésimo dígito', () => {
    expect(posicaoAposDigitos('(11) 98765-4321', 0)).toBe(0);
    expect(posicaoAposDigitos('R$ 1,23', 0)).toBe(0);
    expect(posicaoAposDigitos('R$ 1,23', 1)).toBe(4);
    expect(posicaoAposDigitos('12', 1)).toBe(1);
    expect(posicaoAposDigitos('(11) 98765-4321', 2)).toBe(3);
    expect(posicaoAposDigitos('(11) 98765-4321', 3)).toBe(6);
    expect(posicaoAposDigitos('(11) 98765-4321', 99)).toBe(15);
  });
});

describe('número do endereço', () => {
  it('só dígitos, até 10', () => {
    expect(somenteDigitosDoNumero('12a3-4')).toBe('1234');
    expect(somenteDigitosDoNumero('12345678901')).toBe('1234567890');
  });

  it('o valor gravado antes da rc.3 fora do formato volta vazio; S/N e dígitos ficam', () => {
    expect(numeroEnderecoGravado('250')).toBe('250');
    expect(numeroEnderecoGravado('S/N')).toBe('S/N');
    expect(numeroEnderecoGravado('12-B')).toBe('');
    expect(numeroEnderecoGravado('sem número')).toBe('');
    expect(numeroEnderecoGravado('12345678901')).toBe('');
  });
});

describe('mascararCpf', () => {
  it.each([
    ['', ''],
    ['1', '1'],
    ['123', '123'],
    ['1234', '123.4'],
    ['123456', '123.456'],
    ['1234567', '123.456.7'],
    ['123456789', '123.456.789'],
    ['1234567890', '123.456.789-0'],
    ['12345678901', '123.456.789-01'],
    ['123456789012345', '123.456.789-01'],
    ['123.456.789-01', '123.456.789-01'],
    ['12a3', '123'],
  ])('mascara %j como %j', (digitado, esperado) => {
    expect(mascararCpf(digitado)).toBe(esperado);
  });
});
