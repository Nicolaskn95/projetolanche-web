import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type CardapioPainel, type GrupoOpcoes, MAXIMO_GRUPOS_POR_PRODUTO, type Produto } from '@/contratos';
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
  grupoAdicionais,
  grupoPontoCarne,
  produtoXSalada,
} from '../../../apoio/cardapio';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

const xBacon: Produto = {
  ...produtoXSalada,
  id: '65f1a2b3c4d5e6f708192c02',
  nome: 'X-Bacon',
  descricao: '',
  preco: 2990,
  esgotado: true,
  ordem: 1,
  gruposOpcoesIds: [grupoPontoCarne.id, grupoAdicionais.id],
};

/** Lanches com dois produtos (X-Bacon esgotado), Porções e Bebidas vazias. */
const cardapio: CardapioPainel = { ...cardapioPreenchido, produtos: [produtoXSalada, xBacon] };

/** Abre a tela com a sessão renovada e o cardápio dado; as respostas seguintes vêm depois. */
async function abrirTela(inicial: CardapioPainel, ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, inicial], ...depois);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaCardapio />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('region', { name: 'Produtos' });
  return fetchSimulado;
}

function requisicao(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) {
  const { url, opcoes } = chamadaFeita(fetchSimulado, indice);
  return {
    metodo: opcoes.method,
    caminho: new URL(url).pathname,
    corpo: opcoes.body === undefined ? undefined : (JSON.parse(String(opcoes.body)) as unknown),
  };
}

const secao = () => within(screen.getByRole('region', { name: 'Produtos' }));
const categoria = (nome: string) => within(secao().getByRole('group', { name: nome }));
const nomesEm = (nomeCategoria: string) =>
  categoria(nomeCategoria)
    .queryAllByRole('listitem')
    .filter((item) => item.dataset.produto !== undefined)
    .map((item) => item.getAttribute('aria-label'));
const cartao = (nome: string) => within(secao().getByRole('listitem', { name: nome }));
const botao = (nome: string) => secao().getByRole('button', { name: nome });
const anuncio = () => secao().getByRole('status');
const formulario = () => within(secao().getByRole('form'));
const gruposEscolhidos = () => {
  const lista = formulario().queryByRole('list', { name: 'Grupos no produto' });
  return lista ? within(lista).getAllByRole('listitem').map((item) => item.getAttribute('aria-label')) : [];
};

async function adicionarGrupo(nome: string) {
  await userEvent.selectOptions(formulario().getByRole('combobox', { name: 'Grupo para adicionar' }), nome);
  await userEvent.click(formulario().getByRole('button', { name: 'Adicionar grupo' }));
}

describe('TelaCardapio: produtos na tela', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra cada categoria com os produtos na ordem, preço, descrição, grupos e a marca de esgotado', async () => {
    await abrirTela({ ...cardapio, produtos: [xBacon, produtoXSalada] });

    expect(nomesEm('Lanches')).toEqual(['X-Salada', 'X-Bacon']);
    const salada = cartao('X-Salada');
    expect(salada.getByText(/R\$\s25,00/u)).toBeInTheDocument();
    expect(salada.getByText('Pão, hambúrguer, queijo, alface e tomate.')).toBeInTheDocument();
    expect(salada.getByText('Adicionais')).toBeInTheDocument();
    expect(salada.queryByText('Esgotado')).toBeNull();
    const bacon = cartao('X-Bacon');
    expect(bacon.getByText('Esgotado')).toBeInTheDocument();
    expect(bacon.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Ponto da carne', 'Adicionais']);
    expect(categoria('Porções').getByText('Pausada')).toBeInTheDocument();
    expect(categoria('Bebidas').getByText('Nenhum produto em Bebidas ainda.')).toBeInTheDocument();
  });

  it('sem categoria, explica que os produtos ficam dentro de uma', async () => {
    await abrirTela(cardapioVazio);

    expect(secao().getByText('Crie uma categoria primeiro')).toBeInTheDocument();
    expect(secao().queryByRole('button')).toBeNull();
  });
});

describe('TelaCardapio: produto esgotado (RF08)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('esgotar chama a rota do produto e a marca aparece na hora; repor tira a marca', async () => {
    const fetchSimulado = await abrirTela(
      cardapio,
      [200, { ...produtoXSalada, esgotado: true }],
      [200, { ...xBacon, esgotado: false }],
    );

    await userEvent.click(botao('Esgotar X-Salada'));

    expect(await cartao('X-Salada').findByText('Esgotado')).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 2)).toEqual({
      metodo: 'PATCH',
      caminho: `/api/painel/cardapio/produtos/${produtoXSalada.id}/esgotado`,
      corpo: { esgotado: true },
    });
    expect(anuncio()).toHaveTextContent('X-Salada está esgotado: o cliente o vê indisponível.');
    expect(botao('Repor X-Salada')).toHaveFocus();

    await userEvent.click(botao('Repor X-Bacon'));

    expect(await secao().findByText('X-Bacon voltou a ficar disponível.')).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 3).corpo).toEqual({ esgotado: false });
    expect(cartao('X-Bacon').queryByText('Esgotado')).toBeNull();
  });

  it('a recusa da API mostra a mensagem e não muda o produto', async () => {
    await abrirTela(cardapio, [404, respostaErro('PRODUTO_NAO_ENCONTRADO', 'Esse produto não existe mais.')]);

    await userEvent.click(botao('Esgotar X-Salada'));

    expect(await secao().findByRole('alert')).toHaveTextContent('Esse produto não existe mais.');
    expect(cartao('X-Salada').queryByText('Esgotado')).toBeNull();
  });

  it('enquanto uma ação está em andamento, as outras ficam travadas', async () => {
    const fetchSimulado = await abrirTela(cardapio);
    fetchSimulado.mockImplementation(() => new Promise<Response>(() => undefined));

    await userEvent.click(botao('Esgotar X-Salada'));
    await userEvent.click(botao('Repor X-Bacon'));

    expect(botao('Repor X-Bacon')).toHaveAttribute('aria-disabled', 'true');
    expect(botao('Editar X-Bacon')).toHaveAttribute('aria-disabled', 'true');
    expect(botao('Excluir X-Bacon')).toHaveAttribute('aria-disabled', 'true');
    expect(botao('Subir X-Bacon')).toHaveAttribute('aria-disabled', 'true');
    expect(botao('Novo produto em Bebidas')).toHaveAttribute('aria-disabled', 'true');
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });
});

describe('TelaCardapio: criar produto', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('envia o preço em centavos e os grupos na ordem escolhida, e mostra o produto no fim da categoria', async () => {
    const criado: Produto = {
      ...xBacon,
      id: '65f1a2b3c4d5e6f708192c09',
      nome: 'X-Tudo',
      descricao: 'Tudo o que tem.',
      preco: 3250,
      esgotado: false,
      ordem: 2,
    };
    const fetchSimulado = await abrirTela(cardapio, [201, criado]);

    await userEvent.click(botao('Novo produto em Lanches'));
    expect(formulario().getByRole('combobox', { name: 'Categoria' })).toHaveValue(categoriaLanches.id);
    expect(formulario().getByRole('textbox', { name: 'Nome do produto' })).toHaveFocus();
    await userEvent.type(formulario().getByRole('textbox', { name: 'Nome do produto' }), 'X-Tudo');
    expect(formulario().getByText('0 de 500 caracteres')).toBeVisible();
    await userEvent.type(formulario().getByRole('textbox', { name: 'Descrição' }), 'Tudo o que tem.');
    expect(formulario().getByText('15 de 500 caracteres')).toBeVisible();
    expect(formulario().getByRole('textbox', { name: 'Descrição' })).toHaveAccessibleDescription(/15 de 500 caracteres$/u);
    expect(formulario().getByRole('textbox', { name: 'Descrição' })).toHaveAttribute('maxlength', '500');
    await userEvent.type(formulario().getByRole('textbox', { name: 'Preço (R$)' }), '3250');
    expect(formulario().getByRole('textbox', { name: 'Preço (R$)' })).toHaveValue('R$ 32,50');
    await adicionarGrupo('Ponto da carne');
    await adicionarGrupo('Adicionais');
    expect(gruposEscolhidos()).toEqual(['Ponto da carne', 'Adicionais']);
    await userEvent.click(formulario().getByRole('button', { name: 'Criar produto' }));

    expect(await cartao('X-Tudo').findByText(/R\$\s32,50/u)).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 2)).toEqual({
      metodo: 'POST',
      caminho: '/api/painel/cardapio/produtos',
      corpo: {
        categoriaId: categoriaLanches.id,
        nome: 'X-Tudo',
        descricao: 'Tudo o que tem.',
        preco: 3250,
        gruposOpcoesIds: [grupoPontoCarne.id, grupoAdicionais.id],
      },
    });
    expect(nomesEm('Lanches')).toEqual(['X-Salada', 'X-Bacon', 'X-Tudo']);
    expect(anuncio()).toHaveTextContent('X-Tudo entrou no fim de Lanches.');
    expect(botao('Novo produto em Lanches')).toHaveFocus();
  });

  it('um grupo já escolhido sai da lista de escolha, e todos escolhidos tiram o campo', async () => {
    await abrirTela(cardapio);

    await userEvent.click(botao('Novo produto em Bebidas'));
    await adicionarGrupo('Adicionais');

    const escolha = formulario().getByRole('combobox', { name: 'Grupo para adicionar' });
    expect(within(escolha).getAllByRole('option').map((opcao) => opcao.textContent)).toEqual(['Ponto da carne']);
    await adicionarGrupo('Ponto da carne');
    expect(formulario().queryByRole('combobox', { name: 'Grupo para adicionar' })).toBeNull();
    expect(formulario().getByText('Todos os grupos de opções da loja já estão no produto.')).toBeInTheDocument();
  });

  it('sem escolher no seletor, adicionar põe o primeiro grupo disponível, e de novo o que sobrou', async () => {
    await abrirTela(cardapio);

    await userEvent.click(botao('Novo produto em Bebidas'));
    await userEvent.click(formulario().getByRole('button', { name: 'Adicionar grupo' }));
    expect(gruposEscolhidos()).toEqual(['Adicionais']);

    await adicionarGrupo('Ponto da carne');
    expect(gruposEscolhidos()).toEqual(['Adicionais', 'Ponto da carne']);
  });

  it('depois de escolher e adicionar, o seletor volta ao grupo que sobrou', async () => {
    await abrirTela({ ...cardapio, gruposOpcoes: [grupoAdicionais, grupoPontoCarne] });

    await userEvent.click(botao('Novo produto em Bebidas'));
    await adicionarGrupo('Ponto da carne');
    await userEvent.click(formulario().getByRole('button', { name: 'Adicionar grupo' }));

    expect(gruposEscolhidos()).toEqual(['Ponto da carne', 'Adicionais']);
  });

  it('numera os grupos do produto e trava subir no primeiro e descer no último', async () => {
    await abrirTela(cardapio);

    await userEvent.click(botao('Novo produto em Bebidas'));
    await adicionarGrupo('Ponto da carne');
    await adicionarGrupo('Adicionais');

    const lista = within(formulario().getByRole('list', { name: 'Grupos no produto' }));
    const [primeiro, segundo] = lista.getAllByRole('listitem');
    expect(primeiro).toHaveTextContent(/^1/u);
    expect(segundo).toHaveTextContent(/^2/u);
    expect(within(primeiro).getByRole('button', { name: 'Subir Ponto da carne' })).toHaveAttribute('aria-disabled', 'true');
    expect(within(primeiro).getByRole('button', { name: 'Descer Ponto da carne' })).not.toHaveAttribute('aria-disabled');
    expect(within(segundo).getByRole('button', { name: 'Subir Adicionais' })).not.toHaveAttribute('aria-disabled');
    expect(within(segundo).getByRole('button', { name: 'Descer Adicionais' })).toHaveAttribute('aria-disabled', 'true');
    expect(formulario().getByRole('group', { name: 'Grupos de opções' })).toHaveAttribute('tabindex', '-1');
  });

  it('sem motivo para travar, não sobra parágrafo vazio no conjunto de grupos', async () => {
    await abrirTela(cardapio);

    await userEvent.click(botao('Novo produto em Bebidas'));

    const conjunto = formulario().getByRole('group', { name: 'Grupos de opções' });
    expect([...conjunto.querySelectorAll('p')].map((paragrafo) => paragrafo.textContent)).not.toContain('');
  });

  it('sem grupo de opções na loja, diz onde criar', async () => {
    await abrirTela({ ...cardapio, gruposOpcoes: [], produtos: [] });

    await userEvent.click(botao('Novo produto em Lanches'));

    expect(formulario().getByText('Crie grupos na seção Grupos de opções para usá-los aqui.').tagName).toBe('P');
  });

  it('não envia produto sem nome e mostra o erro no campo', async () => {
    const fetchSimulado = await abrirTela(cardapio);

    await userEvent.click(botao('Novo produto em Lanches'));
    await userEvent.click(formulario().getByRole('button', { name: 'Criar produto' }));

    const nome = formulario().getByRole('textbox', { name: 'Nome do produto' });
    expect(nome).toHaveAccessibleDescription('Informe o nome do produto.');
    expect(nome).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('não envia produto sem preço: o campo vazio não vira R$ 0,00 e recebe o foco', async () => {
    const fetchSimulado = await abrirTela(cardapio);

    await userEvent.click(botao('Novo produto em Lanches'));
    await userEvent.type(formulario().getByRole('textbox', { name: 'Nome do produto' }), 'X-Tudo');
    await userEvent.click(formulario().getByRole('button', { name: 'Criar produto' }));

    const preco = formulario().getByRole('textbox', { name: 'Preço (R$)' });
    expect(preco).toHaveAccessibleDescription('Informe o preço do produto. Para um item sem custo, digite 0.');
    expect(preco).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('mostra no campo de preço o detalhe de VALIDACAO devolvido pela API e a mensagem no topo', async () => {
    const erro = {
      ...respostaErro('VALIDACAO', 'Confira os campos informados.'),
      detalhes: [{ campo: 'preco', mensagem: 'Preço alto demais.' }],
    };
    await abrirTela(cardapio, [400, erro]);

    await userEvent.click(botao('Novo produto em Lanches'));
    await userEvent.type(formulario().getByRole('textbox', { name: 'Nome do produto' }), 'X-Tudo');
    await userEvent.type(formulario().getByRole('textbox', { name: 'Preço (R$)' }), '999');
    await userEvent.click(formulario().getByRole('button', { name: 'Criar produto' }));

    expect(await formulario().findByRole('alert')).toHaveTextContent('Confira os campos informados.');
    expect(formulario().getByRole('textbox', { name: 'Preço (R$)' })).toHaveAccessibleDescription('Preço alto demais.');
  });

  it('o erro da API na lista de grupos fica nela, que recebe o foco', async () => {
    const erro = {
      ...respostaErro('VALIDACAO', 'Confira os campos informados.'),
      detalhes: [{ campo: 'gruposOpcoesIds', mensagem: 'Há grupo de opções repetido no produto.' }],
    };
    await abrirTela(cardapio, [400, erro]);

    await userEvent.click(botao('Editar X-Salada'));
    await userEvent.click(formulario().getByRole('button', { name: 'Salvar produto' }));

    const grupos = await formulario().findByRole('group', { name: 'Grupos de opções' });
    expect(grupos).toHaveAccessibleDescription('Há grupo de opções repetido no produto.');
    expect(grupos).toHaveFocus();
  });

  it('criado em outra categoria, o anúncio diz qual', async () => {
    const criado: Produto = { ...xBacon, id: '65f1a2b3c4d5e6f708192c09', nome: 'Suco', categoriaId: categoriaBebidas.id };
    const fetchSimulado = await abrirTela(cardapio, [201, criado]);

    await userEvent.click(botao('Novo produto em Lanches'));
    await userEvent.type(formulario().getByRole('textbox', { name: 'Nome do produto' }), 'Suco');
    await userEvent.type(formulario().getByRole('textbox', { name: 'Preço (R$)' }), '0');
    await userEvent.selectOptions(formulario().getByRole('combobox', { name: 'Categoria' }), 'Bebidas');
    await userEvent.click(formulario().getByRole('button', { name: 'Criar produto' }));

    expect(await secao().findByText('Suco entrou no fim de Bebidas.')).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 2).corpo).toMatchObject({ categoriaId: categoriaBebidas.id, preco: 0 });
    expect(nomesEm('Bebidas')).toEqual(['Suco']);
  });

  it('cancelar fecha o formulário sem chamar a API e devolve o foco', async () => {
    const fetchSimulado = await abrirTela(cardapio);

    await userEvent.click(botao('Novo produto em Bebidas'));
    await userEvent.click(formulario().getByRole('button', { name: 'Cancelar' }));

    expect(secao().queryByRole('form')).toBeNull();
    expect(botao('Novo produto em Bebidas')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });
});

describe('TelaCardapio: editar produto', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('abre com os dados do produto e envia a nova ordem dos grupos e a nova categoria', async () => {
    const salvo: Produto = {
      ...xBacon,
      categoriaId: categoriaBebidas.id,
      ordem: 0,
      gruposOpcoesIds: [grupoAdicionais.id, grupoPontoCarne.id],
    };
    const fetchSimulado = await abrirTela(cardapio, [200, salvo]);

    await userEvent.click(botao('Editar X-Bacon'));
    expect(formulario().getByRole('textbox', { name: 'Nome do produto' })).toHaveValue('X-Bacon');
    expect(formulario().getByRole('textbox', { name: 'Preço (R$)' })).toHaveValue('R$ 29,90');
    expect(gruposEscolhidos()).toEqual(['Ponto da carne', 'Adicionais']);
    await userEvent.click(formulario().getByRole('button', { name: 'Descer Ponto da carne' }));
    expect(gruposEscolhidos()).toEqual(['Adicionais', 'Ponto da carne']);
    expect(formulario().getByRole('button', { name: 'Descer Ponto da carne' })).toHaveFocus();
    await userEvent.selectOptions(formulario().getByRole('combobox', { name: 'Categoria' }), 'Bebidas');
    await userEvent.click(formulario().getByRole('button', { name: 'Salvar produto' }));

    expect(await secao().findByText('Produto salvo: X-Bacon.')).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 2)).toEqual({
      metodo: 'PUT',
      caminho: `/api/painel/cardapio/produtos/${xBacon.id}`,
      corpo: {
        categoriaId: categoriaBebidas.id,
        nome: 'X-Bacon',
        descricao: '',
        preco: 2990,
        gruposOpcoesIds: [grupoAdicionais.id, grupoPontoCarne.id],
      },
    });
    expect(nomesEm('Lanches')).toEqual(['X-Salada']);
    expect(nomesEm('Bebidas')).toEqual(['X-Bacon']);
    expect(botao('Editar X-Bacon')).toHaveFocus();
  });

  it('tirar um grupo do produto o devolve à lista de escolha', async () => {
    await abrirTela(cardapio);

    await userEvent.click(botao('Editar X-Salada'));
    await userEvent.click(formulario().getByRole('button', { name: 'Tirar Adicionais do produto' }));

    expect(gruposEscolhidos()).toEqual([]);
    expect(formulario().getByText('Nenhum grupo no produto.')).toBeInTheDocument();
    const escolha = formulario().getByRole('combobox', { name: 'Grupo para adicionar' });
    expect(within(escolha).getAllByRole('option').map((opcao) => opcao.textContent)).toEqual([
      'Adicionais',
      'Ponto da carne',
    ]);
  });

  it(`com ${MAXIMO_GRUPOS_POR_PRODUTO} grupos, não deixa adicionar outro e diz o limite`, async () => {
    const grupos: GrupoOpcoes[] = Array.from({ length: MAXIMO_GRUPOS_POR_PRODUTO + 1 }, (_, i) => ({
      ...grupoPontoCarne,
      id: `65f1a2b3c4d5e6f7081930${String(i).padStart(2, '0')}`,
      nome: `Grupo ${String(i + 1).padStart(2, '0')}`,
    }));
    const cheio = { ...produtoXSalada, gruposOpcoesIds: grupos.slice(0, MAXIMO_GRUPOS_POR_PRODUTO).map((g) => g.id) };
    await abrirTela({ ...cardapio, produtos: [cheio], gruposOpcoes: grupos });

    await userEvent.click(botao('Editar X-Salada'));

    expect(gruposEscolhidos()).toHaveLength(MAXIMO_GRUPOS_POR_PRODUTO);
    expect(formulario().getByRole('button', { name: 'Adicionar grupo' })).toBeDisabled();
    expect(formulario().getByText(`Até ${MAXIMO_GRUPOS_POR_PRODUTO} grupos por produto.`)).toBeInTheDocument();
  });

  it('GRUPO_OPCOES_NAO_ENCONTRADO fica no topo do formulário, que continua aberto', async () => {
    await abrirTela(cardapio, [404, respostaErro('GRUPO_OPCOES_NAO_ENCONTRADO', 'Esse grupo não existe mais.')]);

    await userEvent.click(botao('Editar X-Salada'));
    await userEvent.click(formulario().getByRole('button', { name: 'Salvar produto' }));

    expect(await formulario().findByRole('alert')).toHaveTextContent('Esse grupo não existe mais.');
    expect(formulario().getByRole('textbox', { name: 'Nome do produto' })).toHaveValue('X-Salada');
  });

  it('cancelar a edição não chama a API e devolve o foco ao botão', async () => {
    const fetchSimulado = await abrirTela(cardapio);

    await userEvent.click(botao('Editar X-Salada'));
    await userEvent.click(formulario().getByRole('button', { name: 'Cancelar' }));

    expect(botao('Editar X-Salada')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });
});

describe('TelaCardapio: reordenar produtos', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('pelo teclado desce o produto, envia a lista completa da categoria e mantém o foco no botão', async () => {
    const fetchSimulado = await abrirTela(cardapio, [204]);

    botao('Descer X-Salada').focus();
    await userEvent.keyboard('{Enter}');

    expect(await secao().findByText('X-Salada agora é o 2º de 2 em Lanches.')).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 2)).toEqual({
      metodo: 'PUT',
      caminho: `/api/painel/cardapio/ordenacao/categorias/${categoriaLanches.id}/produtos`,
      corpo: { ids: [xBacon.id, produtoXSalada.id] },
    });
    expect(nomesEm('Lanches')).toEqual(['X-Bacon', 'X-Salada']);
    expect(botao('Descer X-Salada')).toHaveFocus();
    expect(botao('Descer X-Salada')).toHaveAttribute('aria-disabled', 'true');
  });

  it('sobe o produto com o botão de subir', async () => {
    const fetchSimulado = await abrirTela(cardapio, [204]);

    await userEvent.click(botao('Subir X-Bacon'));

    expect(await secao().findByText('X-Bacon agora é o 1º de 2 em Lanches.')).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 2).corpo).toEqual({ ids: [xBacon.id, produtoXSalada.id] });
    expect(botao('Subir X-Bacon')).toHaveFocus();
  });

  it('ORDEM_INVALIDA mostra a mensagem e recarrega o cardápio', async () => {
    const fetchSimulado = await abrirTela(
      cardapio,
      [422, respostaErro('ORDEM_INVALIDA', 'A lista mudou. Confira a ordem.')],
      [200, { ...cardapio, produtos: [{ ...xBacon, ordem: 0 }, { ...produtoXSalada, ordem: 1 }] }],
    );

    await userEvent.click(botao('Descer X-Salada'));

    expect(await secao().findByRole('alert')).toHaveTextContent('A lista mudou. Confira a ordem.');
    await vi.waitFor(() => expect(nomesEm('Lanches')).toEqual(['X-Bacon', 'X-Salada']));
    expect(requisicao(fetchSimulado, 3)).toMatchObject({ metodo: 'GET', caminho: '/api/painel/cardapio' });
  });

  it('outro erro na reordenação mostra a mensagem e mantém a ordem, sem recarregar', async () => {
    const fetchSimulado = await abrirTela(cardapio, [
      404,
      respostaErro('CATEGORIA_NAO_ENCONTRADA', 'Essa categoria não existe mais.'),
    ]);

    await userEvent.click(botao('Descer X-Salada'));

    expect(await secao().findByRole('alert')).toHaveTextContent('Essa categoria não existe mais.');
    expect(nomesEm('Lanches')).toEqual(['X-Salada', 'X-Bacon']);
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });
});

describe('TelaCardapio: excluir produto', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('exclui depois de confirmar, leva o foco ao título e desconta o produto do grupo', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido, [204]);

    await userEvent.click(botao('Excluir X-Salada'));
    expect(secao().getByText('Excluir este produto?')).toBeInTheDocument();
    await userEvent.click(botao('Confirmar exclusão'));

    expect(await secao().findByText('X-Salada foi excluído.')).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 2)).toEqual({
      metodo: 'DELETE',
      caminho: `/api/painel/cardapio/produtos/${produtoXSalada.id}`,
      corpo: undefined,
    });
    expect(nomesEm('Lanches')).toEqual([]);
    expect(secao().getByRole('heading', { name: 'Produtos' })).toHaveFocus();
    const grupos = within(screen.getByRole('region', { name: 'Grupos de opções' }));
    expect(within(grupos.getByRole('listitem', { name: 'Adicionais' })).getByText('Ainda não está em nenhum produto')).toBeInTheDocument();
  });

  it('a exclusão recusada mostra a mensagem, mantém o produto e devolve o foco', async () => {
    await abrirTela(cardapio, [404, respostaErro('PRODUTO_NAO_ENCONTRADO', 'Esse produto não existe mais.')]);

    await userEvent.click(botao('Excluir X-Bacon'));
    await userEvent.click(botao('Confirmar exclusão'));

    expect(await secao().findByRole('alert')).toHaveTextContent('Esse produto não existe mais.');
    expect(nomesEm('Lanches')).toEqual(['X-Salada', 'X-Bacon']);
    expect(botao('Excluir X-Bacon')).toHaveFocus();
  });

  it('desistir da exclusão não chama a API e devolve o foco ao botão', async () => {
    const fetchSimulado = await abrirTela(cardapio);

    await userEvent.click(botao('Excluir X-Salada'));
    await userEvent.click(botao('Cancelar'));

    expect(botao('Excluir X-Salada')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });
});
