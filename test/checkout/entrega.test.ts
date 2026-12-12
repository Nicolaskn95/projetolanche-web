import { describe, expect, it } from 'vitest';

import {
  aplicarBusca,
  CAMPOS_VAZIOS,
  comEnderecoGuardado,
  aplicarRecarga,
  entregaEscolhida,
  entregaVigente,
  taxaDoResumo,
  estadoInicial,
  paraOutroEndereco,
  podeContinuar,
  taxaDaEntrega,
  type EstadoEntrega,
} from '@/checkout/entrega';
import type { EnderecoEntrega } from '@/contratos';

import { consultaCentroAtendido, zonaCentro, zonaMooca } from '../apoio/entregas';

const guardado: EnderecoEntrega = {
  cep: '01001000',
  logradouro: 'Rua Antiga',
  numero: '100',
  complemento: 'apto 12',
  pontoReferencia: 'Perto da padaria',
  bairro: 'Mooca',
  cidade: 'São Paulo',
  uf: 'SP',
};

const delivery: EstadoEntrega = { ...estadoInicial(0), tipo: 'delivery', cep: '01001000' };

const atendido = aplicarBusca(delivery, { situacao: 'atendido', endereco: consultaCentroAtendido.endereco, zona: zonaCentro }, null);

function escolherBairro(estado: EstadoEntrega, guardadoDaBusca: EnderecoEntrega | null) {
  return aplicarBusca(estado, { situacao: 'escolher_bairro', bairros: [zonaCentro, zonaMooca] }, guardadoDaBusca);
}

describe('estadoInicial', () => {
  it('sem endereços lembrados, já vai direto ao CEP digitado', () => {
    expect(estadoInicial(0)).toEqual({ tipo: null, origem: 'outro', cep: '', campos: CAMPOS_VAZIOS, busca: { etapa: 'sem_cep' } });
  });

  it('com endereços lembrados, espera o cliente escolher um ou outro', () => {
    expect(estadoInicial(1).origem).toBeNull();
  });
});

describe('aplicarBusca', () => {
  it('atendido traz a rua do CEP e mantém o que o cliente completou', () => {
    const comNumero = { ...delivery, campos: { ...CAMPOS_VAZIOS, numero: '7', logradouro: 'Digitada' } };

    const estado = aplicarBusca(comNumero, consultaCentroAtendido, null);

    expect(estado.campos).toEqual({ ...CAMPOS_VAZIOS, numero: '7', logradouro: 'Praça da Sé' });
    expect(estado.busca).toEqual({ etapa: 'atendido', endereco: consultaCentroAtendido.endereco, zona: zonaCentro });
  });

  it('atendido num CEP sem rua (cidade de CEP único) mantém a rua que já estava', () => {
    const endereco = { ...consultaCentroAtendido.endereco, logradouro: null };
    const comRua = { ...delivery, campos: { ...CAMPOS_VAZIOS, logradouro: 'Rua Antiga' } };

    const estado = aplicarBusca(comRua, { situacao: 'atendido', endereco, zona: zonaCentro }, null);

    expect(estado.campos.logradouro).toBe('Rua Antiga');
  });

  it('não atendido bloqueia o Delivery', () => {
    expect(aplicarBusca(delivery, { situacao: 'nao_atendido' }, null).busca).toEqual({ etapa: 'nao_atendido' });
  });

  it('escolher bairro mostra a lista, sem bairro marcado', () => {
    expect(escolherBairro(delivery, null).busca).toEqual({
      etapa: 'escolher_bairro',
      bairros: [zonaCentro, zonaMooca],
      bairroId: null,
    });
  });

  it('escolher bairro com um endereço lembrado marca o bairro dele, se estiver na lista com o mesmo texto', () => {
    expect(escolherBairro(delivery, guardado).busca).toMatchObject({ bairroId: zonaMooca.id });
  });

  it.each([
    ['outro bairro', { ...guardado, bairro: 'Moóca' }],
    ['outra cidade', { ...guardado, cidade: 'Santo André' }],
  ])('escolher bairro com o endereço lembrado de %s não marca nenhum', (_caso, outro) => {
    expect(escolherBairro(delivery, outro).busca).toMatchObject({ bairroId: null });
  });
});

describe('comEnderecoGuardado', () => {
  it('preenche o formulário com o endereço lembrado e começa a busca do CEP dele', () => {
    const estado = comEnderecoGuardado(delivery, guardado, 0);

    expect(estado).toEqual({
      tipo: 'delivery',
      origem: 0,
      cep: '01001000',
      campos: { logradouro: 'Rua Antiga', numero: '100', complemento: 'apto 12', pontoReferencia: 'Perto da padaria' },
      busca: { etapa: 'buscando' },
    });
  });

  it('complemento e ponto de referência sem valor viram campos vazios', () => {
    const estado = comEnderecoGuardado(delivery, { ...guardado, complemento: null, pontoReferencia: null }, 1);

    expect(estado.campos).toMatchObject({ complemento: '', pontoReferencia: '' });
  });

  it('número gravado fora do formato volta vazio para corrigir; S/N e dígitos ficam', () => {
    expect(comEnderecoGuardado(delivery, { ...guardado, numero: '12-B' }, 0).campos.numero).toBe('');
    expect(comEnderecoGuardado(delivery, { ...guardado, numero: 'S/N' }, 0).campos.numero).toBe('S/N');
  });
});

describe('taxaDaEntrega', () => {
  it('a Retirada não tem taxa (RF05)', () => {
    expect(taxaDaEntrega({ ...atendido, tipo: 'retirada' })).toBe(0);
  });

  it('sem tipo escolhido não há taxa', () => {
    expect(taxaDaEntrega({ ...atendido, tipo: null })).toBe(0);
  });

  it('no Delivery atendido é a taxa da zona devolvida pelo servidor (RF11)', () => {
    expect(taxaDaEntrega(atendido)).toBe(500);
  });

  it('no Delivery com bairro escolhido na lista é a taxa do bairro', () => {
    const estado = escolherBairro(delivery, guardado);

    expect(taxaDaEntrega(estado)).toBe(0);
    expect(taxaDaEntrega(escolherBairro(delivery, { ...guardado, bairro: 'Centro' }))).toBe(500);
  });

  it.each([
    ['sem CEP', delivery],
    ['sem bairro escolhido', escolherBairro(delivery, null)],
    ['não atendido', aplicarBusca(delivery, { situacao: 'nao_atendido' }, null)],
  ])('no Delivery %s a taxa ainda não é conhecida', (_caso, estado) => {
    expect(taxaDaEntrega(estado)).toBeNull();
  });
});

describe('entregaEscolhida', () => {
  const completo = { ...atendido, campos: { ...atendido.campos, numero: ' 10 ' } };

  it('na Retirada é só o tipo', () => {
    expect(entregaEscolhida({ ...completo, tipo: 'retirada' })).toEqual({ sucesso: true, entrega: { tipo: 'retirada' } });
  });

  it('no Delivery atendido junta o que o cliente digitou ao bairro, à cidade e à UF do CEP', () => {
    expect(entregaEscolhida(completo)).toEqual({
      sucesso: true,
      entrega: {
        tipo: 'delivery',
        taxaEsperada: 500,
        endereco: {
          cep: '01001000',
          logradouro: 'Praça da Sé',
          numero: '10',
          complemento: null,
          pontoReferencia: null,
          bairro: 'Centro',
          cidade: 'São Paulo',
          uf: 'SP',
        },
      },
    });
  });

  it('no Delivery com bairro da lista usa o bairro e a cidade dele, sem UF', () => {
    const estado = { ...escolherBairro(delivery, guardado), campos: { ...CAMPOS_VAZIOS, logradouro: 'Rua A', numero: '1', complemento: 'casa' } };

    expect(entregaEscolhida(estado)).toMatchObject({
      sucesso: true,
      entrega: { endereco: { bairro: 'Mooca', cidade: 'São Paulo', uf: null, complemento: 'casa', pontoReferencia: null } },
    });
  });

  it('leva a taxa mostrada no resumo: a do bairro escolhido na lista (S6-13)', () => {
    const estado = { ...escolherBairro(delivery, guardado), campos: { ...CAMPOS_VAZIOS, logradouro: 'Rua A', numero: '1' } };

    expect(entregaEscolhida(estado)).toMatchObject({ sucesso: true, entrega: { taxaEsperada: 0 } });
    expect(entregaEscolhida(estado)).not.toHaveProperty('entrega.pontoEntrega');
  });

  it('no Delivery sem número e sem bairro diz o que falta, por campo', () => {
    const resultado = entregaEscolhida({ ...escolherBairro(delivery, null), campos: { ...CAMPOS_VAZIOS, logradouro: 'Rua A' } });

    expect(resultado).toEqual({
      sucesso: false,
      erros: { campos: expect.objectContaining({ numero: 'Informe o número só com dígitos, ou marque "Sem número".', bairro: 'Informe o bairro.' }) },
    });
  });

  it('"Sem número" vai como S/N e número com letras é recusado', () => {
    const semNumero = { ...completo, campos: { ...completo.campos, numero: 'S/N' } };
    const comLetras = { ...completo, campos: { ...completo.campos, numero: '12-B' } };

    expect(entregaEscolhida(semNumero)).toMatchObject({ sucesso: true, entrega: { endereco: { numero: 'S/N' } } });
    expect(entregaEscolhida(comLetras)).toMatchObject({ sucesso: false });
  });

  it('sem tipo escolhido pede a escolha', () => {
    expect(entregaEscolhida({ ...completo, tipo: null })).toEqual({
      sucesso: false,
      erros: { campos: { tipo: 'Escolha entre retirar na loja e receber em casa.' } },
    });
  });
});

describe('podeContinuar', () => {
  it.each([
    ['sem tipo', { ...delivery, tipo: null }, true],
    ['na Retirada', { ...delivery, tipo: 'retirada' }, true],
    ['no Delivery atendido', atendido, true],
    ['no Delivery escolhendo o bairro', escolherBairro(delivery, null), true],
    ['no Delivery sem CEP', delivery, false],
    ['no Delivery não atendido', aplicarBusca(delivery, { situacao: 'nao_atendido' }, null), false],
  ] as const)('%s: %s', (_caso, estado, esperado) => {
    expect(podeContinuar(estado)).toBe(esperado);
  });
});

describe('paraOutroEndereco', () => {
  it('esquece o endereço lembrado e volta ao CEP vazio, mantendo o tipo', () => {
    expect(paraOutroEndereco(comEnderecoGuardado(delivery, guardado, 0))).toEqual({ ...estadoInicial(0), tipo: 'delivery' });
  });
});

describe('entregaVigente (taxa esperada igual à do resumo, p23)', () => {
  const concluida = { tipo: 'delivery', taxaEsperada: 500, endereco: { cep: '01001000', logradouro: 'Praça da Sé', numero: '10', complemento: null, pontoReferencia: null, bairro: 'Centro', cidade: 'São Paulo', uf: 'SP' } } as const;
  const novaZona = { ...zonaCentro, taxa: 800 };
  const recarregado = aplicarRecarga(atendido, { situacao: 'atendido', endereco: consultaCentroAtendido.endereco, zona: novaZona });

  it('sem entrega concluída não há o que enviar', () => {
    expect(entregaVigente(null, atendido, 'bairro', null)).toBeNull();
  });

  it('a Retirada segue como está', () => {
    expect(entregaVigente({ tipo: 'retirada' }, atendido, 'bairro', null)).toEqual({ tipo: 'retirada' });
  });

  it('o Delivery leva a taxa que o resumo mostra agora, e não a de quando o cliente continuou', () => {
    expect(entregaVigente(concluida, recarregado, 'bairro', null)).toEqual({ ...concluida, taxaEsperada: 800 });
    expect(entregaVigente(concluida, atendido, 'bairro', null)).toEqual(concluida);
  });

  it('com a taxa deixando de ser conhecida (bairro não atendido), a entrega volta a ser pedida', () => {
    expect(entregaVigente(concluida, aplicarRecarga(atendido, { situacao: 'nao_atendido' }), 'bairro', null)).toBeNull();
  });

  describe('no modo raio (S6-14)', () => {
    const concluidaRaio = { ...concluida, pontoEntrega: { latitude: -23.5503, longitude: -46.6339 } };

    it('o Delivery concluído pelo bairro não vale mais, e a Retirada segue', () => {
      expect(entregaVigente(concluida, atendido, 'raio', 700)).toBeNull();
      expect(entregaVigente({ tipo: 'retirada' }, atendido, 'raio', 700)).toEqual({ tipo: 'retirada' });
    });

    it('o Delivery com ponto leva a taxa da faixa de agora; sem taxa (recalculando, fora do raio), volta a ser pedido', () => {
      expect(entregaVigente(concluidaRaio, atendido, 'raio', 900)).toEqual({ ...concluidaRaio, taxaEsperada: 900 });
      expect(entregaVigente(concluidaRaio, atendido, 'raio', null)).toBeNull();
    });

    it('o Delivery concluído no raio não vale se a loja voltou ao modo bairro', () => {
      expect(entregaVigente(concluidaRaio, atendido, 'bairro', 900)).toBeNull();
    });
  });
});

describe('taxaDoResumo', () => {
  it('fora do Delivery a taxa é zero, em qualquer modo', () => {
    const retirada = { ...atendido, tipo: 'retirada' } as const;

    expect(taxaDoResumo(retirada, 'bairro', null)).toBe(0);
    expect(taxaDoResumo(retirada, 'raio', 700)).toBe(0);
  });

  it('no Delivery é a do CEP no modo bairro e a da faixa no modo raio, ou nula enquanto não há', () => {
    expect(taxaDoResumo(atendido, 'bairro', 700)).toBe(500);
    expect(taxaDoResumo(atendido, 'raio', 700)).toBe(700);
    expect(taxaDoResumo(atendido, 'raio', null)).toBeNull();
  });
});

describe('aplicarRecarga', () => {
  it('no escolher_bairro mantém o bairro escolhido, com a taxa nova da lista', () => {
    const escolhido = { ...escolherBairro(delivery, guardado) };
    const resultado = aplicarRecarga(escolhido, { situacao: 'escolher_bairro', bairros: [zonaCentro, { ...zonaMooca, taxa: 300 }] });

    expect(resultado.busca).toMatchObject({ bairroId: zonaMooca.id });
    expect(taxaDaEntrega(resultado)).toBe(300);
  });

  it('se o bairro escolhido saiu da lista, nenhum fica marcado', () => {
    const resultado = aplicarRecarga(escolherBairro(delivery, guardado), { situacao: 'escolher_bairro', bairros: [zonaCentro] });

    expect(resultado.busca).toMatchObject({ bairroId: null });
  });

  it('o que o cliente digitou fica', () => {
    const digitado = { ...atendido, campos: { ...atendido.campos, numero: '10' } };

    expect(aplicarRecarga(digitado, { situacao: 'atendido', endereco: consultaCentroAtendido.endereco, zona: zonaCentro }).campos.numero).toBe('10');
  });
});
