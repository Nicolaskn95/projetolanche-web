import { describe, expect, it } from 'vitest';

import {
  guardarSessaoRecemCriada,
  retirarSessaoRecemCriada,
} from '@/sessao/sessao-recem-criada';

import { sessaoLojista } from '../apoio/autenticacao';

describe('sessão recém-criada', () => {
  it('entrega uma única vez a sessão guardada', () => {
    guardarSessaoRecemCriada(sessaoLojista);

    expect(retirarSessaoRecemCriada()).toEqual(sessaoLojista);
    expect(retirarSessaoRecemCriada()).toBeUndefined();
  });

  it('sem sessão guardada não entrega nada', () => {
    expect(retirarSessaoRecemCriada()).toBeUndefined();
  });
});
