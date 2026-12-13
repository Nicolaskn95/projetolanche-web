import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaLoja } from '@/componentes/painel/loja/tela-loja';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { configurarBaseApi, simularRespostasApi } from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { lojaPreenchida, lojaRecemCriada } from '../../../apoio/lojas';
import { aba, abrirAba, abrirTelaLoja, barra, botaoSalvar, envio, esperarSalvo, salvarAlteracoes, trocarTexto } from '../../../apoio/tela-loja';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Tela Loja: abas, barra "Você tem alterações não salvas", descartar e salvar só o que mudou (R6-11). */

beforeEach(() => {
  configurarBaseApi();
});

afterEach(() => {
  window.location.hash = '';
});

const nome = () => screen.getByLabelText('Nome da loja');
const tempoEntrega = () => screen.getByLabelText('Tempo estimado de entrega');
const prazo = () => screen.getByLabelText('Prazo de aceite (minutos)');
const ALTERADA = '(alterações não salvas)';
const COM_ERRO = '(campo com erro)';

describe('TelaLoja: abas', () => {
  it('abre em Dados da loja, com as quatro abas, e só o conteúdo da aberta na tela', async () => {
    await abrirTelaLoja('Dados da loja', lojaPreenchida);

    expect(screen.getAllByRole('tab').map((uma) => uma.textContent)).toEqual(['Dados da loja', 'Pedidos', 'Funcionamento', 'Endereço']);
    expect(aba('Dados da loja')).toHaveAttribute('aria-selected', 'true');
    for (const uma of screen.getAllByRole('tab')) {
      expect(uma).toHaveClass('cursor-pointer');
    }
    expect(screen.getByRole('tabpanel', { name: 'Dados da loja' })).toContainElement(nome());
    expect(screen.queryByRole('region', { name: 'Regras de pedido' })).toBeNull();
  });

  it('o link para o ponto da loja abre direto na aba do endereço', async () => {
    window.location.hash = '#contato-e-endereco';
    simularRespostasApi([200, sessaoLojista], [200, lojaPreenchida]);
    render(
      <ProvedorSessao>
        <CascaPainel>
          <TelaLoja />
        </CascaPainel>
      </ProvedorSessao>,
    );

    expect(await screen.findByRole('region', { name: 'Endereço' })).toBeVisible();
    expect(aba('Endereço')).toHaveAttribute('aria-selected', 'true');
  });

  it('as setas, Home e End trocam de aba e levam o foco; só a aberta fica na ordem do Tab', async () => {
    await abrirTelaLoja('Dados da loja', lojaPreenchida);
    aba('Dados da loja').focus();

    for (const [tecla, esperada] of [
      ['{ArrowLeft}', 'Endereço'],
      ['{ArrowRight}', 'Dados da loja'],
      ['{ArrowRight}', 'Pedidos'],
      ['{End}', 'Endereço'],
      ['{Home}', 'Dados da loja'],
      ['a', 'Dados da loja'],
    ] as const) {
      await userEvent.keyboard(tecla);
      expect(aba(esperada)).toHaveFocus();
      expect(aba(esperada)).toHaveAttribute('aria-selected', 'true');
    }
    expect(screen.getAllByRole('tab').map((uma) => uma.tabIndex)).toEqual([0, -1, -1, -1]);
  });

  it('trocar de aba guarda o que foi digitado, e o ponto marca só as abas alteradas', async () => {
    await abrirTelaLoja('Dados da loja', lojaPreenchida);
    await userEvent.type(nome(), ' 2');
    await abrirAba('Pedidos');
    await trocarTexto(tempoEntrega(), '50');
    await abrirAba('Dados da loja');

    expect(nome()).toHaveValue('Lanche do Zé 2');
    expect(aba('Dados da loja')).toHaveTextContent(ALTERADA);
    expect(aba('Pedidos')).toHaveTextContent(ALTERADA);
    expect(aba('Endereço')).not.toHaveTextContent(ALTERADA);
    await abrirAba('Pedidos');
    expect(tempoEntrega()).toHaveValue('50');
  });

  it('o horário e o endereço marcam cada um a sua aba', async () => {
    await abrirTelaLoja('Endereço', lojaPreenchida);
    await userEvent.type(screen.getByLabelText('Complemento'), '!');
    expect(aba('Endereço')).toHaveTextContent(ALTERADA);
    expect(aba('Funcionamento')).not.toHaveTextContent(ALTERADA);
    expect(aba('Dados da loja')).not.toHaveTextContent(ALTERADA);

    await abrirAba('Funcionamento');
    await userEvent.click(screen.getByRole('button', { name: 'Remover faixa 1 de terça' }));
    expect(aba('Funcionamento')).toHaveTextContent(ALTERADA);
    expect(aba('Pedidos')).not.toHaveTextContent(ALTERADA);
  });
});

describe('TelaLoja: barra de alterações', () => {
  it('ao surgir e ao mostrar um erro, tira o campo em uso de baixo dela', async () => {
    const rolar = vi.spyOn(Element.prototype, 'scrollIntoView');
    await abrirTelaLoja('Pedidos', lojaPreenchida);
    expect(rolar).not.toHaveBeenCalled();

    await trocarTexto(prazo(), '4');
    expect(rolar.mock.contexts).toEqual([prazo()]);
    expect(rolar).toHaveBeenCalledWith({ block: 'nearest' });
    await salvarAlteracoes();

    expect(rolar.mock.contexts.length).toBeGreaterThan(1);
    expect(rolar.mock.contexts.at(-1)).toBe(prazo());
  });

  it('só aparece com alteração e some ao voltar ao valor salvo', async () => {
    await abrirTelaLoja('Dados da loja', lojaPreenchida);
    expect(barra()).toBeNull();

    await userEvent.type(nome(), '!');
    expect(barra()).toHaveTextContent('Você tem alterações não salvas');
    expect(barra()).not.toHaveAttribute('inert');
    expect(barra()).not.toHaveClass('invisible');
    await userEvent.type(nome(), '{Backspace}');

    expect(barra()).toBeNull();
    const escondida = document.querySelector('[aria-label="Alterações não salvas"]');
    expect(escondida).toHaveAttribute('inert');
    expect(escondida).toHaveClass('invisible');
  });

  it('Enter num campo sem alteração não envia nada; com alteração, salva e o foco fica no campo', async () => {
    const fetchSimulado = await abrirTelaLoja('Dados da loja', lojaPreenchida, [200, { ...lojaPreenchida, nome: 'Lanche do Zé 2' }]);
    await userEvent.type(nome(), '{Enter}');
    expect(fetchSimulado).toHaveBeenCalledTimes(2);

    await userEvent.type(nome(), ' 2{Enter}');

    await esperarSalvo();
    expect(nome()).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('Descartar volta todas as abas ao que está salvo, tira os erros e leva o foco para a aba', async () => {
    const fetchSimulado = await abrirTelaLoja('Dados da loja', lojaPreenchida);
    await userEvent.type(nome(), ' 2');
    await abrirAba('Funcionamento');
    await userEvent.click(screen.getByRole('button', { name: 'Remover faixa 1 de terça' }));
    await abrirAba('Pedidos');
    await trocarTexto(prazo(), '4');
    await salvarAlteracoes();
    expect(aba('Pedidos')).toHaveTextContent(COM_ERRO);

    const focar = vi.spyOn(HTMLElement.prototype, 'focus');
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }));

    // Sem rolar: quem descartou continua vendo os campos, não o topo da tela.
    expect(focar).toHaveBeenLastCalledWith({ preventScroll: true });
    expect(barra()).toBeNull();
    expect(prazo()).toHaveValue('15');
    expect(prazo()).not.toHaveAccessibleDescription(expect.stringContaining('pelo menos'));
    expect(aba('Pedidos')).toHaveFocus();
    expect(screen.getAllByRole('tab').map((uma) => uma.textContent)).toEqual(['Dados da loja', 'Pedidos', 'Funcionamento', 'Endereço']);
    await abrirAba('Dados da loja');
    expect(nome()).toHaveValue('Lanche do Zé');
    await abrirAba('Funcionamento');
    expect(screen.getByRole('button', { name: 'Remover faixa 1 de terça' })).toBeVisible();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('a consulta de CEP que chega depois de descartar não preenche nada', async () => {
    const fetchSimulado = await abrirTelaLoja('Endereço', lojaPreenchida);
    let responder: (resposta: Response) => void = () => {};
    fetchSimulado.mockReturnValueOnce(new Promise<Response>((resolver) => { responder = resolver; }));
    await trocarTexto(screen.getByLabelText('CEP'), '01001000');
    expect(screen.getByText('Consultando o CEP…')).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }));
    expect(screen.queryByText('Consultando o CEP…')).toBeNull();
    const endereco = { cep: '01001000', logradouro: 'Praça da Sé', bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' };
    await act(async () => responder(Response.json({ situacao: 'encontrado', endereco }, { status: 200 })));

    expect(screen.getByLabelText('Rua')).toHaveValue('Avenida Paulista');
    expect(barra()).toBeNull();
  });

  it('o CEP que chega com outra aba aberta preenche o endereço sem tirar o foco de onde está', async () => {
    const fetchSimulado = await abrirTelaLoja('Endereço', lojaPreenchida);
    let responder: (resposta: Response) => void = () => {};
    fetchSimulado.mockReturnValueOnce(new Promise<Response>((resolver) => { responder = resolver; }));
    await trocarTexto(screen.getByLabelText('CEP'), '01001000');
    await abrirAba('Dados da loja');
    await userEvent.click(nome());
    const endereco = { cep: '01001000', logradouro: 'Praça da Sé', bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' };
    await act(async () => responder(Response.json({ situacao: 'encontrado', endereco }, { status: 200 })));

    expect(nome()).toHaveFocus();
    await abrirAba('Endereço');
    expect(screen.getByLabelText('Rua')).toHaveValue('Praça da Sé');
  });
});

describe('TelaLoja: salvar alterações', () => {
  it('chama ao mesmo tempo só as rotas das partes mudadas, mostra "Salvando…" e confirma', async () => {
    const fetchSimulado = await abrirTelaLoja('Dados da loja', lojaPreenchida);
    const pendentes: ((resposta: Response) => void)[] = [];
    fetchSimulado.mockImplementation(() => new Promise<Response>((resolver) => pendentes.push(resolver)));
    await userEvent.type(nome(), ' 2');
    await abrirAba('Pedidos');
    await trocarTexto(tempoEntrega(), '50');

    await salvarAlteracoes();

    expect(pendentes).toHaveLength(2);
    expect([2, 3].map((indice) => envio(fetchSimulado, indice).caminho)).toEqual(['/dados', '/regras-pedido']);
    expect(screen.getByRole('button', { name: 'Salvando…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Descartar' })).toBeDisabled();
    // A resposta das regras foi lida antes de o nome ser gravado: ela não pode trazer o nome antigo de volta.
    await act(async () => {
      pendentes[0](Response.json({ ...lojaPreenchida, nome: 'Lanche do Zé 2' }, { status: 200 }));
      pendentes[1](Response.json({ ...lojaPreenchida, tempoEstimadoEntregaMinutos: 50 }, { status: 200 }));
    });

    await esperarSalvo();
    expect(barra()).toBeNull();
    expect(aba('Pedidos')).toHaveFocus();
    expect(tempoEntrega()).toHaveValue('50');
    await abrirAba('Dados da loja');
    expect(nome()).toHaveValue('Lanche do Zé 2');
  });

  it('o que foi digitado enquanto salvava continua na tela, como alteração', async () => {
    const fetchSimulado = await abrirTelaLoja('Dados da loja', lojaPreenchida);
    let responder: (resposta: Response) => void = () => {};
    fetchSimulado.mockReturnValueOnce(new Promise<Response>((resolver) => { responder = resolver; }));
    await userEvent.type(nome(), ' 2');
    await salvarAlteracoes();
    await userEvent.type(nome(), '3');
    await act(async () => responder(Response.json({ ...lojaPreenchida, nome: 'Lanche do Zé 2' }, { status: 200 })));

    expect(nome()).toHaveValue('Lanche do Zé 23');
    expect(barra()).toBeVisible();
  });

  it('erro de validação noutra aba: abre a aba, marca em vermelho, põe o foco no campo e não envia nada', async () => {
    const fetchSimulado = await abrirTelaLoja('Pedidos', lojaPreenchida);
    await trocarTexto(prazo(), '61');
    await abrirAba('Dados da loja');
    await userEvent.type(nome(), ' 2');

    await salvarAlteracoes();

    expect(aba('Pedidos')).toHaveAttribute('aria-selected', 'true');
    expect(aba('Pedidos')).toHaveTextContent(COM_ERRO);
    expect(aba('Dados da loja')).toHaveTextContent(ALTERADA);
    expect(prazo()).toHaveFocus();
    expect(prazo()).toHaveAccessibleDescription(expect.stringContaining('no máximo 60 minutos'));
    expect(within(barra()!).getByRole('alert')).toHaveTextContent('Confira os campos marcados.');
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('com erro na aba aberta e em outra, fica na aberta', async () => {
    await abrirTelaLoja('Dados da loja', lojaPreenchida);
    await userEvent.clear(nome());
    await abrirAba('Pedidos');
    await trocarTexto(prazo(), '4');

    await salvarAlteracoes();

    expect(prazo()).toHaveFocus();
    expect(aba('Dados da loja')).toHaveTextContent(COM_ERRO);
  });

  it('na loja sem endereço, mudar só o nome leva ao endereço que falta (a rota grava os dois juntos)', async () => {
    const fetchSimulado = await abrirTelaLoja('Dados da loja', { ...lojaRecemCriada, telefone: '11987654321' });
    await userEvent.type(nome(), ' 2');

    await salvarAlteracoes();

    expect(aba('Endereço')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByLabelText('CEP')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('falha da API mantém tudo na tela, diz o que não foi salvo e deixa tentar de novo', async () => {
    const falha = respostaErro('ERRO_INTERNO', 'Mensagem da API.');
    await abrirTelaLoja('Dados da loja', lojaPreenchida, [500, falha], [200, { ...lojaPreenchida, nome: 'Lanche do Zé 2' }]);
    await userEvent.type(nome(), ' 2');

    await salvarAlteracoes();

    expect(await screen.findByRole('alert')).toHaveTextContent('Contato e endereço: Mensagem da API.');
    expect(nome()).toHaveValue('Lanche do Zé 2');
    expect(botaoSalvar()).toBeEnabled();
    await salvarAlteracoes();
    await esperarSalvo();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('a confirmação some sozinha depois de uns segundos', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      await abrirTelaLoja('Dados da loja', lojaPreenchida, [200, { ...lojaPreenchida, nome: 'Lanche do Zé 2' }]);
      await userEvent.type(nome(), ' 2');
      await salvarAlteracoes();
      await esperarSalvo();

      await act(() => vi.advanceTimersByTimeAsync(4000));

      await waitFor(() => expect(screen.queryByText('Alterações salvas.')).toBeNull());
    } finally {
      vi.useRealTimers();
    }
  });
});
