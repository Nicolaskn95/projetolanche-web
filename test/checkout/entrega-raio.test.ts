import { describe, expect, it } from 'vitest';

import { estadoInicial } from '@/checkout/entrega';
import {
  aplicarCalculo,
  aplicarCepRaio,
  aplicarEnderecoDoAparelho,
  aplicarLocalizacao,
  avisoDoMapa,
  comEnderecoLembrado,
  comFalha,
  comPinoMovido,
  comPosicaoDoAparelho,
  enderecoParaLocalizar,
  entregaRaioEscolhida,
  localNoMapa,
  localPendente,
  estadoRaioInicial,
  foraDoRaio,
  paraOutroEnderecoRaio,
  semearDoBairro,
  semLocal,
  taxaDoRaio,
  ZOOM_REGIAO,
  type EstadoRaio,
} from '@/checkout/entrega-raio';
import type { EnderecoLembrado } from '@/checkout/registro-cliente';

import { enderecoDaSe, pontoLojaDeTeste } from '../apoio/entregas';

const outroPonto = { latitude: -23.5614, longitude: -46.6558 };

const AVISO_CONFERIR = 'Confira o endereço, principalmente a rua e o número: a localização do aparelho é aproximada.';

const completo: EstadoRaio = {
  ...estadoRaioInicial(0),
  cep: '01001000',
  campos: { logradouro: 'Praça da Sé', numero: '10', complemento: '', pontoReferencia: '' },
  lugar: { bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' },
};

const lembrado: EnderecoLembrado = {
  cep: '01001000',
  logradouro: 'Praça da Sé',
  numero: '10',
  complemento: 'apto 2',
  pontoReferencia: null,
  bairro: 'Sé',
  cidade: 'São Paulo',
  uf: null,
};

describe('estado inicial do modo raio', () => {
  it('sem endereço lembrado já é "outro endereço"; com lembrado, o cliente ainda não escolheu', () => {
    expect(estadoRaioInicial(0).origem).toBe('outro');
    expect(estadoRaioInicial(1).origem).toBeNull();
    expect(estadoRaioInicial(2).origem).toBeNull();
    expect(estadoRaioInicial(0)).toMatchObject({ pino: null, vista: null, calculo: { etapa: 'nenhum' }, trabalho: 'ocioso', aviso: null });
  });

  it('"outro endereço" volta ao zero, sem pino nem taxa', () => {
    expect(paraOutroEnderecoRaio()).toEqual(estadoRaioInicial(0));
  });
});

describe('comEnderecoLembrado (p13)', () => {
  it('com ponto guardado, a taxa é recalculada por ele, sem mapa', () => {
    const estado = comEnderecoLembrado(estadoRaioInicial(1), { ...lembrado, pontoEntrega: pontoLojaDeTeste }, 0);

    expect(estado).toMatchObject({
      origem: 0,
      pino: { coordenadas: pontoLojaDeTeste, origem: 'guardado' },
      vista: null,
      calculo: { etapa: 'calculando' },
    });
  });

  it('sem ponto, é endereço novo: texto preenchido, sem pino e sem taxa', () => {
    const estado = comEnderecoLembrado(estadoRaioInicial(1), lembrado, 0);

    expect(estado).toMatchObject({
      origem: 0,
      cep: '01001000',
      campos: { logradouro: 'Praça da Sé', numero: '10', complemento: 'apto 2', pontoReferencia: '' },
      lugar: { bairro: 'Sé', cidade: 'São Paulo', uf: '' },
      pino: null,
      calculo: { etapa: 'nenhum' },
    });
  });
});

describe('aplicarCepRaio (p2, S6-7)', () => {
  const consulta = { situacao: 'encontrado', endereco: { cep: '01001000', logradouro: 'Praça da Sé', bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' } } as const;

  it('preenche rua, bairro, cidade e UF', () => {
    expect(aplicarCepRaio({ ...estadoRaioInicial(0), trabalho: 'cep' }, consulta)).toMatchObject({
      trabalho: 'ocioso',
      aviso: null,
      campos: { logradouro: 'Praça da Sé' },
      lugar: { bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' },
    });
  });

  it('o que o serviço não trouxe fica como o cliente digitou', () => {
    const digitado = { ...completo, campos: { ...completo.campos, logradouro: 'Rua do Cliente' }, lugar: { ...completo.lugar, bairro: 'Bairro do Cliente' } };
    const estado = aplicarCepRaio(digitado, { situacao: 'encontrado', endereco: { ...consulta.endereco, logradouro: null, bairro: null } });

    expect(estado.campos.logradouro).toBe('Rua do Cliente');
    expect(estado.lugar.bairro).toBe('Bairro do Cliente');
  });

  it.each([
    ['nao_encontrado', 'Não achamos este CEP. Digite o endereço.'],
    ['indisponivel', 'Não conseguimos consultar o CEP agora. Digite o endereço.'],
  ] as const)('%s: avisa e mantém o texto', (situacao, aviso) => {
    expect(aplicarCepRaio({ ...completo, trabalho: 'cep' }, { situacao })).toEqual({ ...completo, trabalho: 'ocioso', aviso });
  });
});

describe('pino e vista (p6)', () => {
  const achado = { situacao: 'encontrado', coordenadas: pontoLojaDeTeste } as const;
  const perto = { situacao: 'aproximado', coordenadas: pontoLojaDeTeste } as const;

  it('encontrado já vai calcular a taxa, sem mapa; aproximado abre o mapa na região, sem taxa (R6-9)', () => {
    const calculado = { ...completo, calculo: { etapa: 'atendido', taxa: 500 } } as const;

    expect(aplicarLocalizacao(calculado, achado)).toMatchObject({
      pino: { coordenadas: pontoLojaDeTeste, origem: 'encontrado' },
      vista: null,
      calculo: { etapa: 'calculando' },
    });
    expect(aplicarLocalizacao(calculado, perto)).toMatchObject({
      pino: { origem: 'aproximado' },
      vista: { centro: pontoLojaDeTeste, zoom: ZOOM_REGIAO },
      calculo: { etapa: 'nenhum' },
    });
  });

  it('localizado o endereço, só o pedido de conferir a localização do aparelho continua na tela', () => {
    expect(aplicarLocalizacao({ ...completo, aviso: AVISO_CONFERIR }, achado).aviso).toBe(AVISO_CONFERIR);
    expect(aplicarLocalizacao({ ...completo, aviso: 'Não achamos este CEP.' }, achado).aviso).toBeNull();
  });

  it('arrastar guarda o pino novo, tira a taxa e não muda a vista', () => {
    const confirmado = { ...aplicarLocalizacao(completo, perto), calculo: { etapa: 'atendido', taxa: 500 } } as const;
    const movido = comPinoMovido(confirmado, outroPonto);

    expect(movido.pino).toEqual({ coordenadas: outroPonto, origem: 'movido' });
    expect(movido.calculo).toEqual({ etapa: 'nenhum' });
    expect(movido.vista).toBe(confirmado.vista);
  });

  it('o aviso sobre o mapa pede para marcar o local, depois para conferir, e some depois de confirmar', () => {
    const impreciso = aplicarLocalizacao(completo, perto);
    const movido = comPinoMovido(impreciso, outroPonto);

    expect(avisoDoMapa(completo)).toBeUndefined();
    expect(avisoDoMapa(impreciso)).toBe('Não achamos o endereço exato no mapa. Toque no local da entrega ou arraste o pino até ele.');
    expect(avisoDoMapa(movido)).toBe('Confira se o pino está no local da entrega.');
    expect(avisoDoMapa({ ...movido, calculo: { etapa: 'atendido', taxa: 0 } })).toBeUndefined();
    expect(avisoDoMapa({ ...movido, calculo: { etapa: 'calculando' } })).toBeUndefined();
  });

  it('mudar o endereço tira o ponto, o mapa e a taxa, e para de localizar o anterior', () => {
    const localizando = { ...comPinoMovido(aplicarLocalizacao(completo, perto), outroPonto), trabalho: 'localizando' } as const;

    expect(semLocal(localizando)).toEqual({ ...completo, trabalho: 'ocioso' });
    expect(semLocal({ ...completo, trabalho: 'cep' }).trabalho).toBe('cep');
  });
});

describe('localPendente (R6-9)', () => {
  it('só o endereço completo e ainda sem ponto espera ser localizado; cada endereço tem a sua chave', () => {
    const pendente = localPendente(completo);

    expect(pendente).toContain('Praça da Sé');
    expect(localPendente({ ...completo, campos: { ...completo.campos, numero: '11' } })).not.toBe(pendente);
    expect(localPendente({ ...completo, campos: { ...completo.campos, complemento: 'Fundos' } })).toBe(pendente);
    expect(localPendente({ ...completo, campos: { ...completo.campos, numero: '' } })).toBeNull();
    expect(localPendente({ ...completo, pino: { coordenadas: outroPonto, origem: 'aproximado' } })).toBeNull();
  });

  it.each([
    ['cep', true],
    ['localizacao', true],
    ['localizando', false],
    ['ocioso', false],
  ] as const)('com o trabalho "%s", esperar o preenchimento: %s', (trabalho, espera) => {
    expect(localPendente({ ...completo, trabalho }) === null).toBe(espera);
  });

  it('a falha não muda a chave: não fica tentando sozinho', () => {
    const falhou = comFalha({ ...completo, trabalho: 'localizando' }, 'Sem resposta.');

    expect(falhou).toEqual({ ...completo, calculo: { etapa: 'falha', mensagem: 'Sem resposta.' } });
    expect(localPendente(falhou)).toBe(localPendente(completo));
  });
});

describe('posição do aparelho (p5, R6-9)', () => {
  it('não vira ponto de entrega: tira o ponto e a taxa de antes e começa a buscar o endereço', () => {
    const antes: EstadoRaio = { ...completo, origem: 0, pino: { coordenadas: outroPonto, origem: 'guardado' }, calculo: { etapa: 'atendido', taxa: 1 }, aviso: 'x' };

    expect(comPosicaoDoAparelho(antes)).toEqual({ ...completo, origem: 'outro', trabalho: 'localizacao' });
  });

  it('o endereço achado preenche o que veio e pede para conferir', () => {
    const estado = aplicarEnderecoDoAparelho(comPosicaoDoAparelho(estadoRaioInicial(0)), { situacao: 'encontrado', endereco: { ...enderecoDaSe, numero: '10' } });

    expect(estado).toEqual({ ...completo, aviso: AVISO_CONFERIR });
  });

  it('campo que o serviço não devolveu (nulo) fica como estava', () => {
    const nulos = { cep: null, logradouro: null, numero: null, bairro: null, cidade: null, uf: null };
    const estado = aplicarEnderecoDoAparelho({ ...completo, trabalho: 'localizacao' }, { situacao: 'encontrado', endereco: nulos });

    expect(estado).toEqual({ ...completo, aviso: AVISO_CONFERIR });
  });

  it('nada achado: avisa e mantém tudo', () => {
    const estado = aplicarEnderecoDoAparelho({ ...completo, trabalho: 'localizacao' }, { situacao: 'nao_encontrado' });

    expect(estado).toEqual({ ...completo, trabalho: 'ocioso', aviso: 'Não achamos o endereço deste ponto. Digite o endereço.' });
  });
});

describe('taxa da faixa (p4, p22)', () => {
  it('atendido guarda a taxa; fora do raio guarda o aviso', () => {
    expect(aplicarCalculo(completo, { situacao: 'atendido', taxa: 700 }).calculo).toEqual({ etapa: 'atendido', taxa: 700 });
    expect(aplicarCalculo(completo, { situacao: 'fora_do_raio' }).calculo).toEqual({ etapa: 'fora_do_raio', mensagem: 'Esta loja não entrega neste local.' });
    expect(foraDoRaio('Fora.')).toEqual({ etapa: 'fora_do_raio', mensagem: 'Fora.' });
  });

  it('só `atendido` tem taxa para o resumo, inclusive a taxa zero', () => {
    expect(taxaDoRaio(aplicarCalculo(completo, { situacao: 'atendido', taxa: 0 }))).toBe(0);
    expect(taxaDoRaio(aplicarCalculo(completo, { situacao: 'fora_do_raio' }))).toBeNull();
    expect(taxaDoRaio({ ...completo, calculo: { etapa: 'calculando' } })).toBeNull();
    expect(taxaDoRaio(completo)).toBeNull();
  });
});

describe('endereço para localizar e entrega escolhida', () => {
  it('só localiza com CEP, rua, número, bairro e cidade; a UF e o resto são opcionais', () => {
    expect(enderecoParaLocalizar(completo)).toEqual({ cep: '01001000', logradouro: 'Praça da Sé', numero: '10', bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' });
    expect(enderecoParaLocalizar({ ...completo, lugar: { ...completo.lugar, uf: '' } })?.uf).toBeNull();
    expect(enderecoParaLocalizar({ ...completo, cep: '0100' })).toBeNull();
    expect(enderecoParaLocalizar({ ...completo, campos: { ...completo.campos, numero: '' } })).toBeNull();
    expect(enderecoParaLocalizar({ ...completo, lugar: { ...completo.lugar, bairro: '' } })).toBeNull();
  });

  const confirmado: EstadoRaio = {
    ...completo,
    pino: { coordenadas: pontoLojaDeTeste, origem: 'encontrado' },
    calculo: { etapa: 'atendido', taxa: 700 },
  };

  it('leva o texto, o pino confirmado e a taxa esperada (p19, p23)', () => {
    const comTextos = { ...confirmado, campos: { ...confirmado.campos, complemento: 'fundos', pontoReferencia: 'Ao lado da igreja' } };

    expect(entregaRaioEscolhida(comTextos)).toEqual({
      sucesso: true,
      entrega: {
        tipo: 'delivery',
        pontoEntrega: pontoLojaDeTeste,
        taxaEsperada: 700,
        endereco: { cep: '01001000', logradouro: 'Praça da Sé', numero: '10', complemento: 'fundos', pontoReferencia: 'Ao lado da igreja', bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' },
      },
    });
  });

  it('complemento e referência em branco viram nulos', () => {
    expect(entregaRaioEscolhida({ ...confirmado, campos: { ...confirmado.campos, complemento: '  ', pontoReferencia: '' } })).toMatchObject({
      entrega: { endereco: { complemento: null, pontoReferencia: null } },
    });
  });

  it.each([
    ['sem pino', { ...confirmado, pino: null }],
    ['sem taxa (ainda não confirmado)', { ...confirmado, calculo: { etapa: 'nenhum' } }],
    ['fora do raio', { ...confirmado, calculo: foraDoRaio('Fora.') }],
  ] as const)('%s: não há entrega', (_caso, estado) => {
    expect(entregaRaioEscolhida(estado)).toEqual({ sucesso: false, erros: { campos: {}, geral: 'Informe o endereço para ver a taxa de entrega.' } });
  });

  it('texto fora do contrato: devolve o que falta por campo', () => {
    const resultado = entregaRaioEscolhida({ ...confirmado, campos: { ...confirmado.campos, logradouro: '' }, lugar: { ...confirmado.lugar, cidade: '' } });

    expect(resultado).toMatchObject({ sucesso: false, erros: { campos: { logradouro: 'Informe a rua.', cidade: 'Informe a cidade.' } } });
  });
});

describe('semearDoBairro (S6-14)', () => {
  it('leva CEP, rua, número e o bairro achado pelo servidor, sem pino nem taxa', () => {
    const bairro = {
      ...estadoInicial(0),
      tipo: 'delivery',
      cep: '01001000',
      campos: { logradouro: 'Praça da Sé', numero: '10', complemento: 'fundos', pontoReferencia: '' },
      busca: { etapa: 'atendido', endereco: { cep: '01001000', logradouro: 'Praça da Sé', bairro: 'Centro', cidade: 'São Paulo', uf: 'SP' }, zona: { id: 'a1b2c3d4e5f6a7b8c9d0e1f2', cidade: 'São Paulo', bairro: 'Centro', taxa: 500 } },
    } as const;

    expect(semearDoBairro(estadoRaioInicial(2), bairro)).toMatchObject({
      origem: 'outro',
      cep: '01001000',
      campos: bairro.campos,
      lugar: { bairro: 'Centro', cidade: 'São Paulo', uf: 'SP' },
      pino: null,
      calculo: { etapa: 'nenhum' },
    });
  });

  it('sem bairro resolvido, só o texto vai', () => {
    const semBusca = { ...estadoInicial(0), cep: '01001', campos: { logradouro: 'Rua A', numero: '1', complemento: '', pontoReferencia: '' } };

    expect(semearDoBairro(estadoRaioInicial(0), semBusca)).toMatchObject({ cep: '01001', lugar: { bairro: '', cidade: '', uf: '' } });
  });
});

describe('texto vazio vindo do serviço não apaga o que o cliente digitou', () => {
  it('no CEP', () => {
    const estado = aplicarCepRaio(completo, { situacao: 'encontrado', endereco: { cep: '01001000', logradouro: '', bairro: '', cidade: 'Osasco', uf: 'SP' } });

    expect(estado.campos.logradouro).toBe('Praça da Sé');
    expect(estado.lugar).toEqual({ bairro: 'Sé', cidade: 'Osasco', uf: 'SP' });
  });

  it('na localização do aparelho', () => {
    const vazios = { cep: '', logradouro: '', numero: null, bairro: '', cidade: '', uf: null };

    expect(aplicarEnderecoDoAparelho(completo, { situacao: 'encontrado', endereco: vazios })).toMatchObject({ cep: '01001000', campos: completo.campos, lugar: completo.lugar });
  });

  it('o que veio sobrepõe o digitado', () => {
    const novo = { cep: '02002000', logradouro: 'Rua Nova', numero: '5', bairro: 'Centro', cidade: 'Santos', uf: 'SP' } as const;

    expect(aplicarEnderecoDoAparelho(completo, { situacao: 'encontrado', endereco: novo })).toMatchObject({
      cep: '02002000',
      campos: { logradouro: 'Rua Nova', numero: '5' },
      lugar: { bairro: 'Centro', cidade: 'Santos', uf: 'SP' },
    });
  });
});

describe('localNoMapa', () => {
  const pino = { coordenadas: pontoLojaDeTeste, origem: 'aproximado' } as const;
  const vista = { centro: pontoLojaDeTeste, zoom: 17 };

  it('só há o que desenhar com o pino e a vista', () => {
    expect(localNoMapa({ ...completo, pino, vista })).toEqual({ pino, vista });
    expect(localNoMapa({ ...completo, pino, vista: null })).toBeNull();
    expect(localNoMapa({ ...completo, pino: null, vista })).toBeNull();
  });
});
