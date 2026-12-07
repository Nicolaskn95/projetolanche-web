import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Cupom } from '@/contratos';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaCupons } from '@/componentes/painel/cupons/tela-cupons';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import {
  chamadaFeita,
  configurarBaseApi,
  FALHA_DE_REDE,
  type RespostaSimulada,
  simularRespostasApi,
} from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { cupomBemvindo, cupomFrete, cupomQuinzePorCento } from '../../../apoio/cupons';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Cupons em /painel/cupons (RF27). */

const AGORA = new Date('2026-11-28T15:00:00.000Z');

async function abrirTela(cupons: readonly Cupom[], ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, { cupons }], ...depois);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaCupons agora={() => AGORA} />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('form', { name: 'Novo cupom' });
  return fetchSimulado;
}

function envio(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) {
  const { url, opcoes } = chamadaFeita(fetchSimulado, indice);
  return {
    caminho: new URL(url).pathname,
    metodo: opcoes.method,
    corpo: opcoes.body === undefined ? undefined : (JSON.parse(String(opcoes.body)) as unknown),
  };
}

const formulario = () => screen.getByRole('form', { name: 'Novo cupom' });
const linha = (codigo: string) => screen.getByRole('listitem', { name: codigo });
const botao = (nome: string) => screen.getByRole('button', { name: nome });
const campo = (rotulo: string) => within(formulario()).getByLabelText(rotulo);

async function preencher(valores: Record<string, string>) {
  for (const [rotulo, texto] of Object.entries(valores)) {
    await userEvent.clear(campo(rotulo));
    if (texto !== '') await userEvent.type(campo(rotulo), texto);
  }
}

describe('TelaCupons: lista', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra cada cupom como voucher em grade com desconto, validade, mínimo, limite, usos e situação', async () => {
    const vencido: Cupom = {
      ...cupomBemvindo,
      id: 'c4b2c3d4e5f6a7b8c9d0e1f2',
      codigo: 'ANTIGO',
      validoAte: '2026-11-27',
    };
    await abrirTela([cupomBemvindo, cupomFrete, vencido]);

    const lista = screen.getByRole('list', { name: 'Cupons da loja' });
    expect(lista.className).toContain('grid');
    expect(lista.className).toContain('grid-cols-1');
    const itens = within(lista).getAllByRole('listitem');
    expect(itens.map((item) => item.getAttribute('aria-label'))).toEqual(['BEMVINDO', 'FRETE2', 'ANTIGO']);

    const bemvindo = within(linha('BEMVINDO'));
    expect(linha('BEMVINDO')).toHaveClass('voucher-cupom');
    expect(linha('BEMVINDO')).not.toHaveClass('voucher-esmaecido');
    expect(linha('BEMVINDO').querySelector('.voucher-divisoria')).not.toBeNull();
    expect(bemvindo.getByText('BEMVINDO')).toHaveClass('voucher-codigo');
    expect(linha('BEMVINDO')).toHaveTextContent(/R\$.5,00/);
    expect(bemvindo.getByText('Até 30/11/2026')).toBeInTheDocument();
    expect(bemvindo.getByText(/R\$.30,00/)).toBeInTheDocument();
    expect(bemvindo.getByText('3 de 10 usos')).toBeInTheDocument();
    expect(bemvindo.getByText('Usos realizados').nextSibling).toHaveTextContent('3');
    expect(bemvindo.getByText('Um uso por cliente')).toBeInTheDocument();
    expect(bemvindo.getByText('Ativo')).toBeInTheDocument();

    const frete = within(linha('FRETE2'));
    expect(linha('FRETE2')).toHaveClass('voucher-cupom', 'voucher-esmaecido');
    expect(frete.getByText('Sem validade')).toBeInTheDocument();
    expect(frete.getByText('Sem mínimo')).toBeInTheDocument();
    expect(frete.getByText('Sem limite')).toBeInTheDocument();
    expect(frete.queryByText('Um uso por cliente')).toBeNull();
    expect(frete.getByText('Inativo')).toBeInTheDocument();

    const antigo = within(linha('ANTIGO'));
    expect(linha('ANTIGO')).toHaveClass('voucher-cupom', 'voucher-esmaecido');
    expect(antigo.getByText('Vencido')).toBeInTheDocument();
    expect(antigo.getByRole('button', { name: 'Editar ANTIGO' })).toBeInTheDocument();
    expect(antigo.getByRole('button', { name: 'Desativar ANTIGO' })).toBeInTheDocument();
    expect(antigo.getByRole('button', { name: 'Excluir ANTIGO' })).toBeInTheDocument();

    expect(campo('Código')).not.toHaveFocus();
  });

  it('sem relógio injetado, reconhece cupom vencido pela data atual', async () => {
    const expirado: Cupom = {
      ...cupomBemvindo,
      id: 'c5b2c3d4e5f6a7b8c9d0e1f2',
      codigo: 'PASSADO',
      validoAte: '2020-01-01',
    };
    simularRespostasApi([200, sessaoLojista], [200, { cupons: [expirado] }]);
    render(
      <ProvedorSessao>
        <CascaPainel>
          <TelaCupons />
        </CascaPainel>
      </ProvedorSessao>,
    );

    const cartao = await screen.findByRole('listitem', { name: 'PASSADO' });
    expect(cartao).toHaveClass('voucher-cupom', 'voucher-esmaecido');
    expect(within(cartao).getByText('Vencido')).toBeInTheDocument();
  });

  it('oferece os tipos Valor fixo e Percentual', async () => {
    await abrirTela([]);

    const opcoes = within(campo('Tipo de desconto')).getAllByRole('option');
    expect(opcoes.map((opcao) => opcao.textContent)).toEqual(['Valor fixo', 'Percentual']);
    expect(campo('Limite de usos')).toHaveAttribute('min', '1');
    expect(campo('Limite de usos')).toHaveAttribute('step', '1');
  });

  it('sem cupons, diz que nenhum foi cadastrado', async () => {
    await abrirTela([]);

    expect(screen.getByText('Nenhum cupom cadastrado.')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Cupons da loja' })).toBeNull();
  });

  it('sem conseguir buscar, mostra o aviso e deixa tentar de novo', async () => {
    simularRespostasApi([200, sessaoLojista], FALHA_DE_REDE, [200, { cupons: [cupomBemvindo] }]);
    render(
      <ProvedorSessao>
        <CascaPainel>
          <TelaCupons />
        </CascaPainel>
      </ProvedorSessao>,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('listitem', { name: 'BEMVINDO' })).toBeInTheDocument();
  });
});

describe('TelaCupons: cadastro', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('com o tipo Percentual, envia o percentual como está e, ao voltar para Valor fixo, envia centavos', async () => {
    const fetchSimulado = await abrirTela([], [201, cupomQuinzePorCento], [201, cupomFrete]);

    await userEvent.selectOptions(campo('Tipo de desconto'), 'percentual');
    await preencher({ Código: 'quinze', 'Percentual do desconto': '15' });
    await userEvent.click(botao('Cadastrar cupom'));
    await screen.findByRole('listitem', { name: 'QUINZE' });

    expect(envio(fetchSimulado, 2).corpo).toMatchObject({ desconto: { tipo: 'percentual', valor: 15 } });
    expect(within(linha('QUINZE')).getByText('15%')).toBeInTheDocument();

    await userEvent.selectOptions(campo('Tipo de desconto'), 'valor_fixo');
    expect(campo('Valor do desconto')).toHaveValue('');
    await preencher({ Código: 'frete2', 'Valor do desconto': '250' });
    await userEvent.click(botao('Cadastrar cupom'));
    await screen.findByRole('listitem', { name: 'FRETE2' });

    expect(envio(fetchSimulado, 3).corpo).toMatchObject({ desconto: { tipo: 'valor_fixo', valor: 250 } });
  });

  it('percentual 0, 101 ou com vírgula mostra a mensagem do contrato no campo, sem chamar a API', async () => {
    const fetchSimulado = await abrirTela([cupomBemvindo]);
    await userEvent.selectOptions(campo('Tipo de desconto'), 'percentual');

    for (const [digitado, mensagem] of [
      ['0', 'O percentual deve ser de 1 a 100.'],
      ['101', 'O percentual deve ser de 1 a 100.'],
      ['15,5', 'O percentual deve ser um número inteiro.'],
    ]) {
      await preencher({ Código: 'quinze', 'Percentual do desconto': digitado });
      await userEvent.click(botao('Cadastrar cupom'));
      expect(await screen.findByLabelText('Percentual do desconto')).toHaveAccessibleDescription(
        expect.stringContaining(mensagem),
      );
    }
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('a edição de um cupom percentual abre no tipo do cupom, com o percentual', async () => {
    const editado = { ...cupomQuinzePorCento, desconto: { tipo: 'percentual', valor: 20 } } as const;
    const fetchSimulado = await abrirTela([cupomBemvindo, cupomQuinzePorCento], [200, editado]);

    await userEvent.click(botao('Editar QUINZE'));
    const edicao = within(screen.getByRole('form', { name: 'Editar QUINZE' }));
    expect(edicao.getByLabelText('Tipo de desconto')).toHaveValue('percentual');
    expect(edicao.getByLabelText('Percentual do desconto')).toHaveValue('15');
    await userEvent.clear(edicao.getByLabelText('Percentual do desconto'));
    await userEvent.type(edicao.getByLabelText('Percentual do desconto'), '20');
    await userEvent.click(edicao.getByRole('button', { name: 'Salvar cupom' }));

    await within(linha('QUINZE')).findByText('20%');
    expect(envio(fetchSimulado, 2).corpo).toMatchObject({ desconto: { tipo: 'percentual', valor: 20 } });
  });

  it('envia o valor em centavos, validade e limite vazios como null, e põe o cupom na lista', async () => {
    const fetchSimulado = await abrirTela([], [201, cupomFrete]);

    await preencher({ Código: 'frete2', 'Valor do desconto': '250' });
    await userEvent.click(botao('Cadastrar cupom'));

    expect(envio(fetchSimulado, 2)).toEqual({
      caminho: '/api/painel/cupons',
      metodo: 'POST',
      corpo: {
        codigo: 'frete2',
        desconto: { tipo: 'valor_fixo', valor: 250 },
        validoAte: null,
        subtotalMinimo: 0,
        limiteUsos: null,
        umUsoPorCliente: false,
      },
    });
    const novoVoucher = await screen.findByRole('listitem', { name: 'FRETE2' });
    expect(novoVoucher).toHaveClass('voucher-cupom');
    expect(screen.getByText('FRETE2 foi cadastrado.')).toHaveAttribute('role', 'status');
    expect(campo('Código')).toHaveValue('');
    expect(campo('Código')).toHaveFocus();
  });

  it('envia validade, mínimo, limite e um uso por cliente quando preenchidos', async () => {
    const fetchSimulado = await abrirTela([], [201, cupomBemvindo]);

    await preencher({
      Código: 'BEMVINDO',
      'Valor do desconto': '500',
      'Subtotal mínimo': '3000',
      'Válido até': '2026-11-30',
      'Limite de usos': '10',
    });
    await userEvent.click(within(formulario()).getByRole('checkbox', { name: 'Um uso por cliente' }));
    await userEvent.click(botao('Cadastrar cupom'));

    expect(envio(fetchSimulado, 2).corpo).toEqual({
      codigo: 'BEMVINDO',
      desconto: { tipo: 'valor_fixo', valor: 500 },
      validoAte: '2026-11-30',
      subtotalMinimo: 3000,
      limiteUsos: 10,
      umUsoPorCliente: true,
    });
  });

  it('não envia com campos inválidos: mostra o motivo de cada campo e foca o primeiro', async () => {
    const fetchSimulado = await abrirTela([]);

    await preencher({ Código: 'a b', 'Valor do desconto': '', 'Limite de usos': '0' });
    await userEvent.click(botao('Cadastrar cupom'));

    expect(campo('Código')).toHaveAccessibleDescription(expect.stringContaining('Código inválido.'));
    expect(campo('Valor do desconto')).toHaveAccessibleDescription(
      expect.stringContaining('Informe o valor do desconto.'),
    );
    expect(campo('Limite de usos')).toHaveAccessibleDescription(
      expect.stringContaining('O limite de usos deve ser pelo menos 1.'),
    );
    expect(campo('Código')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('mostra CUPOM_CODIGO_DUPLICADO no campo do código', async () => {
    await abrirTela(
      [cupomBemvindo],
      [409, respostaErro('CUPOM_CODIGO_DUPLICADO', 'Já existe um cupom com este código.')],
    );

    await preencher({ Código: 'bemvindo', 'Valor do desconto': '5' });
    await userEvent.click(botao('Cadastrar cupom'));

    expect(await screen.findByText('Já existe um cupom com este código.')).toBeInTheDocument();
    expect(campo('Código')).toHaveAccessibleDescription(
      expect.stringContaining('Já existe um cupom com este código.'),
    );
    expect(campo('Código')).toHaveFocus();
  });

  it('mostra os detalhes por campo de uma recusa VALIDACAO do servidor', async () => {
    await abrirTela(
      [],
      [
        400,
        {
          ...respostaErro('VALIDACAO', 'Dados inválidos.'),
          detalhes: [{ campo: 'desconto.valor', mensagem: 'Valor maior que o permitido.' }],
        },
      ],
    );

    await preencher({ Código: 'FRETE2', 'Valor do desconto': '5' });
    await userEvent.click(botao('Cadastrar cupom'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Dados inválidos.');
    expect(campo('Valor do desconto')).toHaveAccessibleDescription(
      expect.stringContaining('Valor maior que o permitido.'),
    );
    expect(campo('Valor do desconto')).toHaveFocus();
  });
});

describe('TelaCupons: editar', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('abre a edição com os campos do cupom, salva pelo PUT e mostra o que a API devolveu', async () => {
    const editado = { ...cupomBemvindo, desconto: { tipo: 'valor_fixo', valor: 700 } } as const;
    const fetchSimulado = await abrirTela([cupomBemvindo], [200, editado]);

    await userEvent.click(botao('Editar BEMVINDO'));
    const edicao = within(screen.getByRole('form', { name: 'Editar BEMVINDO' }));
    expect(edicao.getByLabelText('Valor do desconto')).toHaveValue('R$ 5,00');
    expect(edicao.getByLabelText('Subtotal mínimo')).toHaveValue('R$ 30,00');
    expect(edicao.getByLabelText('Válido até')).toHaveValue('2026-11-30');
    expect(edicao.getByLabelText('Limite de usos')).toHaveValue(10);
    expect(edicao.getByRole('checkbox', { name: 'Um uso por cliente' })).toBeChecked();
    expect(edicao.getByLabelText('Código')).toHaveFocus();
    await userEvent.clear(edicao.getByLabelText('Valor do desconto'));
    await userEvent.type(edicao.getByLabelText('Valor do desconto'), '700');
    await userEvent.click(edicao.getByRole('button', { name: 'Salvar cupom' }));

    expect(envio(fetchSimulado, 2)).toMatchObject({
      caminho: `/api/painel/cupons/${cupomBemvindo.id}`,
      metodo: 'PUT',
      corpo: { desconto: { tipo: 'valor_fixo', valor: 700 }, limiteUsos: 10 },
    });
    expect(await screen.findByText('BEMVINDO foi atualizado.')).toBeInTheDocument();
    expect(linha('BEMVINDO')).toHaveTextContent(/R\$.7,00/);
    expect(botao('Editar BEMVINDO')).toHaveFocus();
  });

  it('cancelar volta ao cupom sem chamar a API', async () => {
    const fetchSimulado = await abrirTela([cupomBemvindo]);

    await userEvent.click(botao('Editar BEMVINDO'));
    await userEvent.click(botao('Cancelar'));

    expect(botao('Editar BEMVINDO')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('cupom que não existe mais: fecha a edição, relê a lista e mostra a mensagem', async () => {
    await abrirTela(
      [cupomBemvindo],
      [404, respostaErro('CUPOM_NAO_ENCONTRADO', 'Cupom não encontrado.')],
      [200, { cupons: [cupomFrete] }],
    );

    await userEvent.click(botao('Editar BEMVINDO'));
    await userEvent.click(botao('Salvar cupom'));

    expect(await screen.findByRole('listitem', { name: 'FRETE2' })).toBeInTheDocument();
    expect(screen.queryByRole('listitem', { name: 'BEMVINDO' })).toBeNull();
    expect(screen.getByText('Cupom não encontrado.')).toBeInTheDocument();
  });
});

describe('TelaCupons: ativar e desativar', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('desativa pela resposta da rota e troca o botão para Ativar', async () => {
    const fetchSimulado = await abrirTela([cupomBemvindo], [200, { ...cupomBemvindo, ativo: false }]);

    await userEvent.click(botao('Desativar BEMVINDO'));

    expect(envio(fetchSimulado, 2)).toEqual({
      caminho: `/api/painel/cupons/${cupomBemvindo.id}/ativo`,
      metodo: 'PATCH',
      corpo: { ativo: false },
    });
    expect(await within(linha('BEMVINDO')).findByText('Inativo')).toBeInTheDocument();
    expect(screen.getByText('BEMVINDO agora está inativo.')).toBeInTheDocument();
    expect(botao('Ativar BEMVINDO')).toBeInTheDocument();
  });

  it('CUPOM_NAO_ENCONTRADO relê a lista e mostra a mensagem', async () => {
    await abrirTela(
      [cupomBemvindo],
      [404, respostaErro('CUPOM_NAO_ENCONTRADO', 'Cupom não encontrado.')],
      [200, { cupons: [] }],
    );

    await userEvent.click(botao('Desativar BEMVINDO'));

    expect(await screen.findByText('Nenhum cupom cadastrado.')).toBeInTheDocument();
    expect(screen.getByText('Cupom não encontrado.')).toBeInTheDocument();
  });
});

describe('TelaCupons: excluir', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('pede confirmação, exclui pelo DELETE e tira o cupom da lista', async () => {
    const fetchSimulado = await abrirTela([cupomBemvindo, cupomFrete], [204]);

    await userEvent.click(botao('Excluir BEMVINDO'));
    expect(
      screen.getByText('Excluir o cupom BEMVINDO? Os pedidos já feitos com ele não mudam.'),
    ).toBeInTheDocument();
    expect(botao('Cancelar')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    await userEvent.click(botao('Confirmar exclusão'));

    expect(envio(fetchSimulado, 2)).toMatchObject({
      caminho: `/api/painel/cupons/${cupomBemvindo.id}`,
      metodo: 'DELETE',
    });
    expect(await screen.findByText('BEMVINDO foi excluído.')).toBeInTheDocument();
    expect(screen.queryByRole('listitem', { name: 'BEMVINDO' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Cupons da loja' })).toHaveFocus();
  });

  it('cancelar a confirmação mantém o cupom e devolve o foco ao Excluir', async () => {
    const fetchSimulado = await abrirTela([cupomBemvindo]);

    await userEvent.click(botao('Excluir BEMVINDO'));
    await userEvent.click(botao('Cancelar'));

    expect(botao('Excluir BEMVINDO')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('falha ao excluir mantém o cupom, mostra a mensagem e devolve o foco ao Excluir', async () => {
    await abrirTela([cupomBemvindo], [500, respostaErro('ERRO_INTERNO', 'Falha ao excluir.')]);

    await userEvent.click(botao('Excluir BEMVINDO'));
    await userEvent.click(botao('Confirmar exclusão'));

    expect(await screen.findByText('Falha ao excluir.')).toBeInTheDocument();
    expect(linha('BEMVINDO')).toBeInTheDocument();
    expect(botao('Excluir BEMVINDO')).toHaveFocus();
  });
});
