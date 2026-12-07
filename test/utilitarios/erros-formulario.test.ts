import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { cadastrarLojistaEntradaSchema } from '@/contratos';
import { ErroApi, ErroRespostaForaDoContrato } from '@/servicos/api/erro-api';
import {
  errosDaValidacao,
  errosDoEnvio,
  lerCamposFormulario,
  MENSAGEM_FALHA_ENVIO,
  primeiroCampoComErro,
} from '@/utilitarios/erros-formulario';

import { entradaCadastro, respostaErro } from '../apoio/autenticacao';

const CAMPOS = ['nome', 'email', 'senha', 'nomeLoja', 'slug'] as const;

function erroApi(codigo: Parameters<typeof respostaErro>[0], mensagem: string, detalhes = []) {
  return new ErroApi(400, { ...respostaErro(codigo, mensagem), detalhes });
}

describe('errosDaValidacao', () => {
  it('dá a cada campo a primeira mensagem do esquema', () => {
    const resultado = cadastrarLojistaEntradaSchema.safeParse({
      ...entradaCadastro,
      slug: 'painel',
      senha: 'curta',
    });

    expect(resultado.success).toBe(false);
    expect(errosDaValidacao(resultado.error!)).toEqual({
      campos: {
        senha: 'A senha deve ter pelo menos 8 caracteres.',
        slug: 'Este endereço é reservado pelo sistema. Escolha outro.',
      },
    });
  });

  it('mantém só a primeira mensagem quando um campo falha em duas regras', () => {
    const esquema = z.object({ a: z.string().min(3, 'curto').regex(/x/, 'sem x') });

    const resultado = esquema.safeParse({ a: 'b' });

    expect(errosDaValidacao(resultado.error!)).toEqual({ campos: { a: 'curto' } });
  });
});

describe('errosDoEnvio', () => {
  it('põe SENHA_ATUAL_INCORRETA no campo da senha atual', () => {
    const erro = erroApi('SENHA_ATUAL_INCORRETA', 'Senha atual incorreta.');

    expect(errosDoEnvio(erro, ['senhaAtual', 'novaSenha'])).toEqual({ campos: { senhaAtual: 'Senha atual incorreta.' } });
  });

  it('põe SLUG_INDISPONIVEL no campo do endereço', () => {
    const erro = erroApi('SLUG_INDISPONIVEL', 'Endereço em uso.');

    expect(errosDoEnvio(erro, CAMPOS)).toEqual({ campos: { slug: 'Endereço em uso.' } });
  });

  it('põe EMAIL_JA_CADASTRADO no campo do e-mail', () => {
    const erro = erroApi('EMAIL_JA_CADASTRADO', 'E-mail já cadastrado.');

    expect(errosDoEnvio(erro, CAMPOS)).toEqual({ campos: { email: 'E-mail já cadastrado.' } });
  });

  it('põe CUPOM_CODIGO_DUPLICADO no campo do código', () => {
    const erro = erroApi('CUPOM_CODIGO_DUPLICADO', 'Já existe um cupom com este código.');

    expect(errosDoEnvio(erro, ['codigo', 'desconto.valor'])).toEqual({
      campos: { codigo: 'Já existe um cupom com este código.' },
    });
  });

  it('mostra no topo o erro de campo que o formulário não tem', () => {
    const erro = erroApi('SLUG_INDISPONIVEL', 'Endereço em uso.');

    expect(errosDoEnvio(erro, ['email', 'senha'])).toEqual({
      campos: {},
      geral: 'Endereço em uso.',
    });
  });

  it.each(['CREDENCIAIS_INVALIDAS', 'LIMITE_REQUISICOES'] as const)(
    'mostra a mensagem de %s no topo do formulário',
    (codigo) => {
      expect(errosDoEnvio(erroApi(codigo, 'Mensagem da API.'), CAMPOS)).toEqual({
        campos: {},
        geral: 'Mensagem da API.',
      });
    },
  );

  it('em VALIDACAO mostra a mensagem no topo e cada detalhe no seu campo', () => {
    const erro = new ErroApi(400, {
      codigo: 'VALIDACAO',
      mensagem: 'Confira os campos informados.',
      detalhes: [
        { campo: 'slug', mensagem: 'Formato inválido.' },
        { campo: 'slug', mensagem: 'Segunda regra.' },
        { campo: 'outro', mensagem: 'Campo que a tela não tem.' },
        { campo: '', mensagem: 'Corpo inteiro.' },
      ],
    });

    expect(errosDoEnvio(erro, CAMPOS)).toEqual({
      campos: { slug: 'Formato inválido.' },
      geral: 'Confira os campos informados.',
    });
  });

  it.each([
    ['resposta fora do contrato', new ErroRespostaForaDoContrato(502, null)],
    ['falha de rede', new TypeError('Failed to fetch')],
  ])('em %s mostra a mensagem genérica no topo', (_caso, erro) => {
    expect(errosDoEnvio(erro, CAMPOS)).toEqual({ campos: {}, geral: MENSAGEM_FALHA_ENVIO });
  });
});

describe('primeiroCampoComErro', () => {
  it('segue a ordem dos campos do formulário', () => {
    expect(primeiroCampoComErro({ campos: { slug: 'x', email: 'y' } }, CAMPOS)).toBe('email');
  });

  it('sem erro de campo não aponta nenhum', () => {
    expect(primeiroCampoComErro({ campos: {}, geral: 'x' }, CAMPOS)).toBeUndefined();
  });
});

describe('lerCamposFormulario', () => {
  it('lê os campos de texto e tira os espaços das pontas, menos da senha', () => {
    const formulario = document.createElement('form');
    formulario.innerHTML = `
      <input name="email" value="  ze@lanche.com " />
      <input name="senha" type="password" value=" com espaço " />
      <input name="senhaAtual" type="password" value=" antiga " />`;

    expect(lerCamposFormulario(formulario)).toEqual({
      email: 'ze@lanche.com',
      senha: ' com espaço ',
      senhaAtual: ' antiga ',
    });
  });
});
