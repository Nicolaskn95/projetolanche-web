import { describe, expect, it, vi } from 'vitest';

import { lerRegistroCliente, SEM_REGISTRO } from '@/checkout/registro-cliente';
import type { EnderecoEntrega } from '@/contratos';

const endereco: EnderecoEntrega = {
  cep: '01001000',
  logradouro: 'Praça da Sé',
  numero: '100',
  complemento: 'apto 12',
  pontoReferencia: null,
  bairro: 'Centro',
  cidade: 'São Paulo',
  uf: 'SP',
};

const registro = { versao: 1, nome: 'Ana Souza', whatsapp: '11987654321', enderecos: [endereco] };

function guardar(slug: string, conteudo: unknown) {
  localStorage.setItem(`projetolanche:cliente:${slug}`, typeof conteudo === 'string' ? conteudo : JSON.stringify(conteudo));
}

describe('lerRegistroCliente', () => {
  it('devolve o registro guardado para a loja do slug', () => {
    guardar('lanche-do-ze', registro);

    expect(lerRegistroCliente('lanche-do-ze')).toEqual(registro);
  });

  it('não devolve o registro de outra loja (E2-7: um registro por loja)', () => {
    guardar('lanche-do-ze', registro);

    expect(lerRegistroCliente('pastel-da-ana')).toBe(SEM_REGISTRO);
  });

  it.each([
    ['de outra versão', { ...registro, versao: 2 }],
    ['com endereço fora do contrato', { ...registro, enderecos: [{ ...endereco, cep: '123' }] }],
    ['sem a lista de endereços', { versao: 1, nome: 'Ana', whatsapp: '11987654321' }],
    ['que não é JSON', '{quebrado'],
  ])('descarta o conteúdo %s', (_caso, conteudo) => {
    guardar('lanche-do-ze', conteudo);

    expect(lerRegistroCliente('lanche-do-ze')).toBe(SEM_REGISTRO);
  });

  it('não devolve registro quando o armazenamento do navegador falha', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });

    expect(lerRegistroCliente('lanche-do-ze')).toBe(SEM_REGISTRO);
  });
});
