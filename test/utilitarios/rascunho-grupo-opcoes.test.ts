import { describe, expect, it } from 'vitest';

import { atualizarGrupoOpcoesEntradaSchema, criarGrupoOpcoesEntradaSchema } from '@/contratos';
import {
  camposDoRascunho,
  comOpcaoAlterada,
  comOpcaoMovida,
  comOpcaoNova,
  entradaDoRascunho,
  rascunhoDoGrupo,
  semOpcao,
} from '@/utilitarios/rascunho-grupo-opcoes';

import { grupoAdicionais } from '../apoio/cardapio';

const [bacon, cheddar] = grupoAdicionais.opcoes;

describe('rascunhoDoGrupo', () => {
  it('sem grupo, começa opcional de até 1 escolha, com uma opção em branco', () => {
    expect(rascunhoDoGrupo()).toEqual({
      nome: '',
      minimo: '0',
      maximo: '1',
      opcoes: [{ chave: 'nova-0', nome: '', preco: '', esgotada: false }],
      criadas: 1,
    });
  });

  it('de um grupo salvo, traz cada opção com o id e o preço em reais', () => {
    expect(rascunhoDoGrupo(grupoAdicionais)).toEqual({
      nome: 'Adicionais',
      minimo: '0',
      maximo: '3',
      opcoes: [
        { chave: bacon.id, id: bacon.id, nome: 'Bacon', preco: '4,00', esgotada: false },
        { chave: cheddar.id, id: cheddar.id, nome: 'Cheddar', preco: '3,50', esgotada: true },
      ],
      criadas: 0,
    });
  });
});

describe('mudanças nas opções do rascunho', () => {
  const inicial = rascunhoDoGrupo(grupoAdicionais);

  it('a opção nova entra em branco no fim, com uma chave que não se repete', () => {
    const duas = comOpcaoNova(comOpcaoNova(inicial));

    expect(duas.opcoes.slice(2)).toEqual([
      { chave: 'nova-0', nome: '', preco: '', esgotada: false },
      { chave: 'nova-1', nome: '', preco: '', esgotada: false },
    ]);
    expect(duas.criadas).toBe(2);
    expect(inicial.opcoes).toHaveLength(2);
  });

  it('altera só a opção da chave', () => {
    const alterado = comOpcaoAlterada(inicial, cheddar.id, { nome: 'Cheddar cremoso', esgotada: false });

    expect(alterado.opcoes).toEqual([
      inicial.opcoes[0],
      { ...inicial.opcoes[1], nome: 'Cheddar cremoso', esgotada: false },
    ]);
    expect(alterado.nome).toBe('Adicionais');
  });

  it('remove só a opção da chave', () => {
    expect(semOpcao(inicial, bacon.id).opcoes).toEqual([inicial.opcoes[1]]);
  });

  it('move a opção uma posição; na ponta, nada muda', () => {
    expect(comOpcaoMovida(inicial, cheddar.id, -1).opcoes.map((o) => o.nome)).toEqual(['Cheddar', 'Bacon']);
    expect(comOpcaoMovida(inicial, bacon.id, 1).opcoes.map((o) => o.nome)).toEqual(['Cheddar', 'Bacon']);
    expect(comOpcaoMovida(inicial, bacon.id, -1).opcoes.map((o) => o.nome)).toEqual(['Bacon', 'Cheddar']);
  });
});

describe('entradaDoRascunho', () => {
  it('envia números, o preço em centavos, as opções na ordem da tela e o id só das existentes', () => {
    const rascunho = comOpcaoAlterada(
      comOpcaoNova(comOpcaoMovida(rascunhoDoGrupo(grupoAdicionais), cheddar.id, -1)),
      'nova-0',
      { nome: 'Ovo', preco: '2,5' },
    );

    const entrada = entradaDoRascunho({ ...rascunho, minimo: '1', maximo: '2' });

    expect(entrada).toEqual({
      nome: 'Adicionais',
      minimo: 1,
      maximo: 2,
      opcoes: [
        { id: cheddar.id, nome: 'Cheddar', precoAdicional: 350, esgotada: true },
        { id: bacon.id, nome: 'Bacon', precoAdicional: 400, esgotada: false },
        { nome: 'Ovo', precoAdicional: 250, esgotada: false },
      ],
    });
    expect(entrada.opcoes[2]).not.toHaveProperty('id');
    expect(atualizarGrupoOpcoesEntradaSchema.safeParse(entrada).success).toBe(true);
  });

  it('o rascunho novo, preenchido, passa no esquema de criação', () => {
    const rascunho = comOpcaoAlterada({ ...rascunhoDoGrupo(), nome: 'Molhos' }, 'nova-0', { nome: 'Barbecue' });

    expect(criarGrupoOpcoesEntradaSchema.safeParse(entradaDoRascunho(rascunho)).data).toEqual({
      nome: 'Molhos',
      minimo: 0,
      maximo: 1,
      opcoes: [{ nome: 'Barbecue', precoAdicional: 0, esgotada: false }],
    });
  });
});

describe('camposDoRascunho', () => {
  it('lista os campos que podem ter erro, na ordem da tela', () => {
    expect(camposDoRascunho(rascunhoDoGrupo(grupoAdicionais))).toEqual([
      'nome',
      'minimo',
      'maximo',
      'opcoes',
      'opcoes.0.nome',
      'opcoes.0.precoAdicional',
      'opcoes.1.nome',
      'opcoes.1.precoAdicional',
    ]);
  });
});
