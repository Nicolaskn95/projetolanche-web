import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CardapioPainel } from '@/contratos';
import { TelaCardapio } from '@/componentes/painel/cardapio/tela-cardapio';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import {
  chamadaFeita,
  configurarBaseApi,
  type RespostaSimulada,
  simularRespostasApi,
} from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import {
  cardapioPreenchido,
  cardapioVazio,
  categoriaBebidas,
  categoriaLanches,
  categoriaPorcoes,
} from '../../../apoio/cardapio';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

function renderizar() {
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaCardapio />
      </CascaPainel>
    </ProvedorSessao>,
  );
}

/** Abre a tela com a sessão renovada e o cardápio dado; as respostas seguintes vêm depois. */
async function abrirTela(cardapio: CardapioPainel, ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, cardapio], ...depois);
  renderizar();
  await screen.findByRole('region', { name: 'Categorias' });
  return fetchSimulado;
}

function requisicao(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) {
  const { url, opcoes, cabecalhos } = chamadaFeita(fetchSimulado, indice);
  return {
    metodo: opcoes.method,
    caminho: new URL(url).pathname,
    corpo: opcoes.body === undefined ? undefined : (JSON.parse(String(opcoes.body)) as unknown),
    autorizacao: cabecalhos.get('Authorization'),
  };
}

const secao = () => within(screen.getByRole('region', { name: 'Categorias' }));
const linha = (nome: string) => secao().getByRole('listitem', { name: nome });
const nomesNaLista = () =>
  secao()
    .getAllByRole('listitem')
    .map((item) => item.getAttribute('aria-label'));
const botao = (nome: string) => secao().getByRole('button', { name: nome });
const anuncio = () => secao().getByRole('status');

describe('TelaCardapio: abertura', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('busca o cardápio com o token da sessão e lista as categorias na ordem, com a pausada marcada', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido);

    expect(requisicao(fetchSimulado, 1)).toMatchObject({
      metodo: 'GET',
      caminho: '/api/painel/cardapio',
      autorizacao: 'Bearer token-acesso-lojista',
    });
    expect(screen.getByRole('heading', { level: 1, name: 'Cardápio' })).toBeInTheDocument();
    expect(nomesNaLista()).toEqual(['Lanches', 'Porções', 'Bebidas']);
    expect(within(linha('Porções')).getByText('Pausada')).toBeInTheDocument();
    expect(within(linha('Lanches')).queryByText('Pausada')).toBeNull();
    expect(within(linha('Porções')).getByText('Porções').className).toContain('text-texto-suave');
    expect(within(linha('Lanches')).getByText('Lanches').className).not.toContain('text-texto-suave');
    expect(within(linha('Bebidas')).getByText('3')).toBeInTheDocument();
    expect(botao('Pausar Lanches')).toBeInTheDocument();
    expect(botao('Retomar Porções')).toBeInTheDocument();
    expect(secao().getByLabelText('Nova categoria')).not.toHaveFocus();
  });

  it('sem categoria, convida a criar a primeira', async () => {
    await abrirTela(cardapioVazio);

    expect(secao().queryByRole('list')).toBeNull();
    expect(secao().getByText('Nenhuma categoria ainda')).toBeInTheDocument();
    expect(secao().getByLabelText('Nova categoria')).toBeInTheDocument();
  });

  it('quando a busca falha mostra a mensagem e deixa tentar de novo', async () => {
    simularRespostasApi(
      [200, sessaoLojista],
      [500, respostaErro('ERRO_INTERNO', 'O servidor não respondeu.')],
      [200, cardapioPreenchido],
    );
    renderizar();

    expect(await screen.findByText('O servidor não respondeu.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('region', { name: 'Categorias' })).toBeInTheDocument();
    expect(nomesNaLista()).toEqual(['Lanches', 'Porções', 'Bebidas']);
  });
});

describe('TelaCardapio: criar e renomear', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('cria a categoria no fim da lista, limpa o campo e deixa o foco nele para a próxima', async () => {
    const doces = { id: '65f1a2b3c4d5e6f708192b04', nome: 'Doces', ordem: 3, ativa: true };
    const fetchSimulado = await abrirTela(cardapioPreenchido, [201, doces]);
    const campo = secao().getByLabelText('Nova categoria');

    await userEvent.type(campo, '  Doces {Enter}');

    expect(await secao().findByRole('listitem', { name: 'Doces' })).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 2)).toEqual({
      metodo: 'POST',
      caminho: '/api/painel/cardapio/categorias',
      corpo: { nome: 'Doces' },
      autorizacao: 'Bearer token-acesso-lojista',
    });
    expect(nomesNaLista()).toEqual(['Lanches', 'Porções', 'Bebidas', 'Doces']);
    expect(secao().getByLabelText('Nova categoria')).toHaveValue('');
    expect(secao().getByLabelText('Nova categoria')).toHaveFocus();
    expect(botao('Adicionar categoria')).toBeEnabled();
    expect(anuncio()).toHaveTextContent('Doces entrou no fim do cardápio.');
  });

  it('cria a primeira categoria num cardápio vazio', async () => {
    await abrirTela(cardapioVazio, [201, categoriaLanches]);

    await userEvent.type(secao().getByLabelText('Nova categoria'), 'Lanches');
    await userEvent.click(botao('Adicionar categoria'));

    expect(await secao().findByRole('listitem', { name: 'Lanches' })).toBeInTheDocument();
    expect(secao().queryByText('Nenhuma categoria ainda')).toBeNull();
  });

  it('não envia nome vazio e mostra o erro no campo', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido);

    await userEvent.click(botao('Adicionar categoria'));

    expect(secao().getByLabelText('Nova categoria')).toHaveAccessibleDescription('Informe o nome da categoria.');
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('mostra no campo o detalhe de VALIDACAO devolvido pela API', async () => {
    await abrirTela(cardapioPreenchido, [
      400,
      { codigo: 'VALIDACAO', mensagem: 'Confira os campos.', detalhes: [{ campo: 'nome', mensagem: 'Nome curto.' }] },
    ]);

    await userEvent.type(secao().getByLabelText('Nova categoria'), 'X{Enter}');

    expect(await secao().findByText('Nome curto.')).toBeInTheDocument();
    expect(secao().getByText('Confira os campos.')).toBeInTheDocument();
  });

  it('renomeia no lugar: o campo abre com o nome atual e o foco volta ao botão depois de salvar', async () => {
    const renomeada = { ...categoriaLanches, nome: 'Hambúrgueres' };
    const fetchSimulado = await abrirTela(cardapioPreenchido, [200, renomeada]);

    await userEvent.click(botao('Renomear Lanches'));
    const campo = within(linha('Lanches')).getByLabelText('Nome da categoria');
    expect(campo).toHaveValue('Lanches');
    expect(campo).toHaveFocus();
    await userEvent.clear(campo);
    await userEvent.type(campo, 'Hambúrgueres{Enter}');

    expect(await secao().findByRole('listitem', { name: 'Hambúrgueres' })).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 2)).toMatchObject({
      metodo: 'PUT',
      caminho: `/api/painel/cardapio/categorias/${categoriaLanches.id}`,
      corpo: { nome: 'Hambúrgueres' },
    });
    expect(nomesNaLista()).toEqual(['Hambúrgueres', 'Porções', 'Bebidas']);
    expect(botao('Renomear Hambúrgueres')).toHaveFocus();
    expect(anuncio()).toHaveTextContent('Nome salvo: Hambúrgueres.');
  });

  it('cancelar a troca de nome não chama a API e devolve o foco', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido);

    await userEvent.click(botao('Renomear Porções'));
    await userEvent.type(within(linha('Porções')).getByLabelText('Nome da categoria'), ' e petiscos');
    await userEvent.click(botao('Cancelar'));

    expect(nomesNaLista()).toEqual(['Lanches', 'Porções', 'Bebidas']);
    expect(botao('Renomear Porções')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('a troca de nome recusada fica aberta com a mensagem da API', async () => {
    await abrirTela(cardapioPreenchido, [
      404,
      respostaErro('CATEGORIA_NAO_ENCONTRADA', 'Essa categoria não existe mais.'),
    ]);

    await userEvent.click(botao('Renomear Bebidas'));
    await userEvent.type(within(linha('Bebidas')).getByLabelText('Nome da categoria'), '!{Enter}');

    expect(await within(linha('Bebidas')).findByRole('alert')).toHaveTextContent(
      'Essa categoria não existe mais.',
    );
  });
});

describe('TelaCardapio: pausar e excluir', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('pausa uma categoria ativa e retoma uma pausada', async () => {
    const fetchSimulado = await abrirTela(
      cardapioPreenchido,
      [200, { ...categoriaLanches, ativa: false }],
      [200, { ...categoriaPorcoes, ativa: true }],
    );

    await userEvent.click(botao('Pausar Lanches'));

    expect(await within(linha('Lanches')).findByText('Pausada')).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 2)).toMatchObject({
      metodo: 'PATCH',
      caminho: `/api/painel/cardapio/categorias/${categoriaLanches.id}/ativa`,
      corpo: { ativa: false },
    });
    expect(anuncio()).toHaveTextContent('Lanches foi pausada e saiu do cardápio do cliente.');
    expect(botao('Retomar Lanches')).toHaveFocus();

    await userEvent.click(botao('Retomar Porções'));

    expect(await secao().findByRole('button', { name: 'Pausar Porções' })).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 3).corpo).toEqual({ ativa: true });
    expect(within(linha('Porções')).queryByText('Pausada')).toBeNull();
    expect(anuncio()).toHaveTextContent('Porções voltou ao cardápio do cliente.');
  });

  it('exclui depois de confirmar e leva o foco ao título da lista', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido, [204]);

    await userEvent.click(botao('Excluir Bebidas'));
    expect(within(linha('Bebidas')).getByText('Excluir esta categoria?')).toBeInTheDocument();
    expect(botao('Cancelar')).toHaveFocus();
    await userEvent.click(botao('Confirmar exclusão'));

    expect(await secao().findByText('Bebidas foi excluída.')).toBeInTheDocument();
    expect(nomesNaLista()).toEqual(['Lanches', 'Porções']);
    expect(requisicao(fetchSimulado, 2)).toMatchObject({
      metodo: 'DELETE',
      caminho: `/api/painel/cardapio/categorias/${categoriaBebidas.id}`,
    });
    expect(secao().getByRole('heading', { name: 'Categorias' })).toHaveFocus();
  });

  it('desistir da exclusão não chama a API e devolve o foco ao botão', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido);

    await userEvent.click(botao('Excluir Lanches'));
    await userEvent.click(botao('Cancelar'));

    expect(nomesNaLista()).toEqual(['Lanches', 'Porções', 'Bebidas']);
    expect(botao('Excluir Lanches')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('CATEGORIA_COM_PRODUTOS mostra a mensagem da API e mantém a categoria', async () => {
    await abrirTela(cardapioPreenchido, [
      409,
      respostaErro('CATEGORIA_COM_PRODUTOS', 'Tire os produtos da categoria antes de excluir.'),
    ]);

    await userEvent.click(botao('Excluir Lanches'));
    await userEvent.click(botao('Confirmar exclusão'));

    expect(await secao().findByRole('alert')).toHaveTextContent(
      'Tire os produtos da categoria antes de excluir.',
    );
    expect(nomesNaLista()).toEqual(['Lanches', 'Porções', 'Bebidas']);
    expect(botao('Excluir Lanches')).toHaveFocus();
  });

  it('enquanto uma ação está em andamento, as outras da lista ficam travadas', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido);
    fetchSimulado.mockImplementation(() => new Promise<Response>(() => undefined));

    await userEvent.click(botao('Pausar Lanches'));
    await userEvent.click(botao('Excluir Bebidas'));
    await userEvent.click(botao('Descer Porções'));

    expect(botao('Excluir Bebidas')).toHaveAttribute('aria-disabled', 'true');
    expect(botao('Renomear Bebidas')).toHaveAttribute('aria-disabled', 'true');
    expect(anuncio()).toHaveTextContent('Salvando…');
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });
});

describe('TelaCardapio: reordenar', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('pelo teclado sobe a categoria, envia a lista completa e mantém o foco no botão', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido, [204]);

    botao('Subir Bebidas').focus();
    await userEvent.keyboard('{Enter}');

    expect(await secao().findByText('Bebidas agora é a 2ª de 3.')).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 2)).toEqual({
      metodo: 'PUT',
      caminho: '/api/painel/cardapio/ordenacao/categorias',
      corpo: { ids: [categoriaLanches.id, categoriaBebidas.id, categoriaPorcoes.id] },
      autorizacao: 'Bearer token-acesso-lojista',
    });
    expect(nomesNaLista()).toEqual(['Lanches', 'Bebidas', 'Porções']);
    expect(within(linha('Bebidas')).getByText('2')).toBeInTheDocument();
    expect(botao('Subir Bebidas')).toHaveFocus();
  });

  it('desce a categoria e devolve o foco ao botão depois que a linha muda de lugar', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido);
    let responder = () => undefined as void;
    fetchSimulado.mockImplementation(
      () => new Promise<Response>((resolver) => (responder = () => resolver(new Response(null, { status: 204 })))),
    );

    botao('Descer Lanches').focus();
    await userEvent.keyboard('{Enter}');
    // O navegador tira o foco do botão quando a linha é movida no DOM; o jsdom não faz isso.
    botao('Descer Lanches').blur();
    responder();

    expect(await secao().findByText('Lanches agora é a 2ª de 3.')).toBeInTheDocument();
    expect(nomesNaLista()).toEqual(['Porções', 'Lanches', 'Bebidas']);
    expect(botao('Descer Lanches')).toHaveFocus();
  });

  it('nas pontas, subir a primeira e descer a última não fazem nada', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido);

    expect(botao('Subir Lanches')).toHaveAttribute('aria-disabled', 'true');
    expect(botao('Descer Bebidas')).toHaveAttribute('aria-disabled', 'true');
    expect(botao('Descer Lanches')).not.toHaveAttribute('aria-disabled');
    await userEvent.click(botao('Subir Lanches'));
    await userEvent.click(botao('Descer Bebidas'));

    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('ORDEM_INVALIDA mostra a mensagem e recarrega o cardápio', async () => {
    const atualizado = { ...cardapioPreenchido, categorias: [categoriaBebidas, categoriaLanches] };
    const fetchSimulado = await abrirTela(
      cardapioPreenchido,
      [422, respostaErro('ORDEM_INVALIDA', 'O cardápio mudou. Confira a ordem de novo.')],
      [200, atualizado],
    );

    await userEvent.click(botao('Descer Lanches'));

    expect(await secao().findByRole('alert')).toHaveTextContent('O cardápio mudou. Confira a ordem de novo.');
    await vi.waitFor(() => expect(nomesNaLista()).toEqual(['Bebidas', 'Lanches']));
    expect(requisicao(fetchSimulado, 3)).toMatchObject({ metodo: 'GET', caminho: '/api/painel/cardapio' });
  });

  it('se o recarregamento falha, uma criação que termina depois não tira a tela de falha', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido);
    let responderCriacao = () => undefined as void;
    const doces = { id: '65f1a2b3c4d5e6f708192b04', nome: 'Doces', ordem: 3, ativa: true };
    fetchSimulado
      .mockImplementationOnce(
        () =>
          new Promise<Response>((resolver) => {
            responderCriacao = () => resolver(new Response(JSON.stringify(doces), { status: 201 }));
          }),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify(respostaErro('ORDEM_INVALIDA', 'Mudou.')), { status: 422 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(respostaErro('ERRO_INTERNO', 'Sem resposta.')), { status: 500 }));

    await userEvent.type(secao().getByLabelText('Nova categoria'), 'Doces{Enter}');
    await userEvent.click(botao('Descer Lanches'));
    expect(await screen.findByText('Sem resposta.')).toBeInTheDocument();
    await act(async () => {
      responderCriacao();
      await new Promise((resolver) => setTimeout(resolver, 0));
    });

    expect(fetchSimulado).toHaveBeenCalledTimes(5);
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Categorias' })).toBeNull();
  });

  it('outro erro na reordenação mostra a mensagem e mantém a ordem, sem recarregar', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido, [
      500,
      respostaErro('ERRO_INTERNO', 'Não deu certo agora.'),
    ]);

    await userEvent.click(botao('Descer Lanches'));

    expect(await secao().findByRole('alert')).toHaveTextContent('Não deu certo agora.');
    expect(nomesNaLista()).toEqual(['Lanches', 'Porções', 'Bebidas']);
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
    expect(anuncio()).toBeEmptyDOMElement();
  });
});
