import { describe, expect, it, vi } from 'vitest';

import { gravarRegistroCliente, lerRegistroCliente, SEM_REGISTRO } from '@/checkout/registro-cliente';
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

describe('gravarRegistroCliente', () => {
  const ana = { nome: 'Ana Souza', whatsapp: '11987654321' };
  const outro: EnderecoEntrega = { ...endereco, cep: '03101000', numero: '250', complemento: null, bairro: 'Mooca' };

  function guardado(slug = 'lanche-do-ze') {
    return JSON.parse(String(localStorage.getItem(`projetolanche:cliente:${slug}`))) as unknown;
  }

  it('sem registro, grava nome, WhatsApp e, no Delivery, o endereço enviado (RF04, RF16)', () => {
    gravarRegistroCliente('lanche-do-ze', ana, { tipo: 'delivery', taxaEsperada: 500, endereco });

    expect(guardado()).toEqual({ versao: 1, ...ana, enderecos: [endereco] });
  });

  it('na Retirada, troca nome e WhatsApp e mantém os endereços', () => {
    guardar('lanche-do-ze', registro);

    gravarRegistroCliente('lanche-do-ze', { nome: 'Ana S.', whatsapp: '11912345678' }, { tipo: 'retirada' });

    expect(guardado()).toEqual({ versao: 1, nome: 'Ana S.', whatsapp: '11912345678', enderecos: [endereco] });
  });

  it('põe o endereço enviado no início da lista', () => {
    guardar('lanche-do-ze', registro);

    gravarRegistroCliente('lanche-do-ze', ana, { tipo: 'delivery', taxaEsperada: 500, endereco: outro });

    expect(guardado()).toMatchObject({ enderecos: [outro, endereco] });
  });

  it('não repete o mesmo CEP, número e complemento: o enviado substitui o antigo e vai para o início', () => {
    const atualizado = { ...endereco, pontoReferencia: 'Perto da praça' };
    guardar('lanche-do-ze', { ...registro, enderecos: [outro, endereco] });

    gravarRegistroCliente('lanche-do-ze', ana, { tipo: 'delivery', taxaEsperada: 500, endereco: atualizado });

    expect(guardado()).toMatchObject({ enderecos: [atualizado, outro] });
  });

  it.each([
    ['o CEP', { cep: '01002000' }],
    ['o número', { numero: '101' }],
    ['o complemento', { complemento: null }],
  ])('muda %s, é outro endereço', (_campo, mudanca) => {
    const diferente = { ...endereco, ...mudanca };
    guardar('lanche-do-ze', registro);

    gravarRegistroCliente('lanche-do-ze', ana, { tipo: 'delivery', taxaEsperada: 500, endereco: diferente });

    expect(guardado()).toMatchObject({ enderecos: [diferente, endereco] });
  });

  it('no modo raio, grava o ponto confirmado junto do endereço e nunca a taxa (p13)', () => {
    const ponto = { latitude: -23.5503, longitude: -46.6339 };

    gravarRegistroCliente('lanche-do-ze', ana, { tipo: 'delivery', taxaEsperada: 700, endereco, pontoEntrega: ponto });

    expect(guardado()).toEqual({ versao: 1, ...ana, enderecos: [{ ...endereco, pontoEntrega: ponto }] });
    expect(String(localStorage.getItem('projetolanche:cliente:lanche-do-ze'))).not.toMatch(/taxa|700/u);
    expect(lerRegistroCliente('lanche-do-ze').enderecos[0]).toEqual({ ...endereco, pontoEntrega: ponto });
  });

  it('o mesmo endereço enviado de novo troca o ponto guardado pelo novo', () => {
    const antigo = { latitude: -23.55, longitude: -46.63 };
    const novo = { latitude: -23.56, longitude: -46.64 };
    guardar('lanche-do-ze', { ...registro, enderecos: [{ ...endereco, pontoEntrega: antigo }] });

    gravarRegistroCliente('lanche-do-ze', ana, { tipo: 'delivery', taxaEsperada: 0, endereco, pontoEntrega: novo });

    expect(guardado()).toMatchObject({ enderecos: [{ ...endereco, pontoEntrega: novo }] });
  });

  it('endereço do modo bairro (ponto nulo) é guardado sem ponto', () => {
    gravarRegistroCliente('lanche-do-ze', ana, { tipo: 'delivery', taxaEsperada: 500, endereco, pontoEntrega: null });

    expect(guardado()).toEqual({ versao: 1, ...ana, enderecos: [endereco] });
  });

  it('descarta um ponto guardado fora do contrato, sem perder o endereço', () => {
    guardar('lanche-do-ze', { ...registro, enderecos: [{ ...endereco, pontoEntrega: { latitude: 200, longitude: 0 } }] });

    expect(lerRegistroCliente('lanche-do-ze')).toBe(SEM_REGISTRO);
  });

  it('grava só no registro da loja do slug (E2-7)', () => {
    guardar('pastel-da-ana', registro);

    gravarRegistroCliente('lanche-do-ze', { nome: 'Bia', whatsapp: '11912345678' }, { tipo: 'retirada' });

    expect(guardado('pastel-da-ana')).toEqual(registro);
  });

  it('com o armazenamento falhando, não quebra', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    expect(() => gravarRegistroCliente('lanche-do-ze', ana, { tipo: 'retirada' })).not.toThrow();
  });
});
