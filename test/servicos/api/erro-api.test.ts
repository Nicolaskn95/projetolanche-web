import { describe, expect, it } from 'vitest';

import { ErroApi, temCodigo } from '@/servicos/api/erro-api';

import { respostaErro } from '../../apoio/autenticacao';

describe('temCodigo', () => {
  it('reconhece um ErroApi com o código pedido', () => {
    expect(temCodigo(new ErroApi(401, respostaErro('NAO_AUTENTICADO')), 'NAO_AUTENTICADO')).toBe(true);
  });

  it('recusa um ErroApi com outro código', () => {
    expect(temCodigo(new ErroApi(401, respostaErro('SESSAO_INVALIDA')), 'NAO_AUTENTICADO')).toBe(false);
  });

  it('recusa um objeto que só imita o código, sem ser ErroApi', () => {
    expect(temCodigo({ codigo: 'NAO_AUTENTICADO' }, 'NAO_AUTENTICADO')).toBe(false);
  });
});
