import { describe, expect, it } from 'vitest';

import { entradaDoEntregador } from '@/utilitarios/entregadores';

describe('entradaDoEntregador', () => {
  it('manda o WhatsApp só com dígitos e o nome como está', () => {
    expect(entradaDoEntregador({ nome: 'João', whatsapp: '(11) 98765-4321' })).toEqual({
      nome: 'João',
      whatsapp: '11987654321',
    });
  });
});
