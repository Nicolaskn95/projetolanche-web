import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CardapioPainel, GrupoOpcoes } from '@/contratos';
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
import { cardapioPreenchido, cardapioVazio, grupoAdicionais } from '../../../apoio/cardapio';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

const [bacon, cheddar] = grupoAdicionais.opcoes;

/** Abre a tela com a sessão renovada e o cardápio dado; as respostas seguintes vêm depois. */
async function abrirTela(cardapio: CardapioPainel, ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, cardapio], ...depois);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaCardapio />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('region', { name: 'Grupos de opções' });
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

const secao = () => within(screen.getByRole('region', { name: 'Grupos de opções' }));
const cartao = (nome: string) => secao().getByRole('listitem', { name: nome });
const nomesDosGrupos = () =>
  secao()
    .getAllByRole('listitem')
    .filter((item) => item.dataset.grupo !== undefined)
    .map((item) => item.getAttribute('aria-label'));
const botao = (nome: string) => secao().getByRole('button', { name: nome });
const anuncio = () => secao().getByRole('status');
const formulario = () => within(secao().getByRole('form'));
const opcaoDoFormulario = (posicao: number) => within(formulario().getByRole('group', { name: `Opção ${posicao}` }));

describe('TelaCardapio: grupos de opções na tela', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('lista os grupos com a regra, o uso e as opções, com preço e a esgotada marcada', async () => {
    await abrirTela(cardapioPreenchido);

    expect(nomesDosGrupos()).toEqual(['Adicionais', 'Ponto da carne']);
    const adicionais = within(cartao('Adicionais'));
    expect(adicionais.getByText('Opcional, até 3 escolhas')).toBeInTheDocument();
    expect(adicionais.getByText('Usado em 1 produto')).toBeInTheDocument();
    expect(within(cartao('Bacon')).getByText(/R\$\s4,00/u)).toBeInTheDocument();
    expect(within(cartao('Bacon')).queryByText('Esgotada')).toBeNull();
    expect(within(cartao('Cheddar')).getByText('Esgotada')).toBeInTheDocument();
    expect(within(cartao('Bacon')).getByText('Bacon')).not.toHaveClass('line-through');
    expect(within(cartao('Cheddar')).getByText('Cheddar')).toHaveClass('line-through');
    const ponto = within(cartao('Ponto da carne'));
    expect(ponto.getByText('Obrigatório, escolher 1')).toBeInTheDocument();
    expect(ponto.getByText('Ainda não está em nenhum produto')).toBeInTheDocument();
    expect(within(cartao('Ao ponto')).getByText('Sem custo')).toBeInTheDocument();
  });

  it('sem grupo, convida a criar o primeiro', async () => {
    await abrirTela(cardapioVazio);

    expect(secao().getByText('Nenhum grupo de opções ainda')).toBeInTheDocument();
    expect(botao('Novo grupo de opções')).toBeInTheDocument();
  });
});

describe('TelaCardapio: opção esgotada', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('esgota uma opção disponível e repõe uma esgotada, mantendo o foco no botão', async () => {
    const comBaconEsgotado: GrupoOpcoes = {
      ...grupoAdicionais,
      opcoes: [{ ...bacon, esgotada: true }, cheddar],
    };
    const fetchSimulado = await abrirTela(
      cardapioPreenchido,
      [200, comBaconEsgotado],
      [200, { ...comBaconEsgotado, opcoes: [{ ...bacon, esgotada: true }, { ...cheddar, esgotada: false }] }],
    );

    await userEvent.click(botao('Esgotar Bacon'));

    expect(await within(cartao('Bacon')).findByText('Esgotada')).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 2)).toEqual({
      metodo: 'PATCH',
      caminho: `/api/painel/cardapio/grupos-opcoes/${grupoAdicionais.id}/opcoes/${bacon.id}/esgotada`,
      corpo: { esgotada: true },
    });
    expect(anuncio()).toHaveTextContent('Bacon está esgotada em todos os produtos.');
    expect(botao('Repor Bacon')).toHaveFocus();

    await userEvent.click(botao('Repor Cheddar'));

    expect(await secao().findByText('Cheddar voltou a ficar disponível.')).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 3).corpo).toEqual({ esgotada: false });
    expect(within(cartao('Cheddar')).queryByText('Esgotada')).toBeNull();
  });

  it('a recusa da API mostra a mensagem e não muda a opção', async () => {
    await abrirTela(cardapioPreenchido, [404, respostaErro('OPCAO_NAO_ENCONTRADA', 'Essa opção não existe mais.')]);

    await userEvent.click(botao('Esgotar Bacon'));

    expect(await secao().findByRole('alert')).toHaveTextContent('Essa opção não existe mais.');
    expect(within(cartao('Bacon')).queryByText('Esgotada')).toBeNull();
  });

  it('enquanto uma ação está em andamento, as outras ficam travadas', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido);
    fetchSimulado.mockImplementation(() => new Promise<Response>(() => undefined));

    await userEvent.click(botao('Esgotar Bacon'));
    await userEvent.click(botao('Repor Cheddar'));

    expect(botao('Repor Cheddar')).toHaveAttribute('aria-disabled', 'true');
    expect(botao('Excluir Ponto da carne')).toHaveAttribute('aria-disabled', 'true');
    expect(botao('Editar Ponto da carne')).toHaveAttribute('aria-disabled', 'true');
    expect(anuncio()).toHaveTextContent('Salvando…');
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });
});

describe('TelaCardapio: criar grupo', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('recusa no campo certo o máximo menor que o mínimo e o mínimo maior que as opções, sem enviar', async () => {
    const fetchSimulado = await abrirTela(cardapioVazio);

    await userEvent.click(botao('Novo grupo de opções'));
    expect(formulario().getByLabelText('Nome do grupo')).toHaveFocus();
    await userEvent.type(formulario().getByLabelText('Nome do grupo'), 'Molhos');
    await userEvent.type(opcaoDoFormulario(1).getByLabelText('Nome da opção'), 'Barbecue');
    await userEvent.clear(formulario().getByLabelText('Mínimo de escolhas'));
    await userEvent.type(formulario().getByLabelText('Mínimo de escolhas'), '2');
    await userEvent.click(botao('Criar grupo'));

    expect(formulario().getByLabelText('Mínimo de escolhas')).toHaveAccessibleDescription(
      expect.stringContaining('O mínimo de escolhas não pode ser maior que a quantidade de opções.'),
    );
    expect(formulario().getByLabelText('Máximo de escolhas')).toHaveAccessibleDescription(
      expect.stringContaining('O máximo de escolhas não pode ser menor que o mínimo.'),
    );
    expect(formulario().getByLabelText('Mínimo de escolhas')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('os campos de mínimo e máximo são numéricos inteiros, e a lista de opções recebe foco por código', async () => {
    await abrirTela(cardapioVazio);
    await userEvent.click(botao('Novo grupo de opções'));

    const minimo = formulario().getByLabelText('Mínimo de escolhas');
    const maximo = formulario().getByLabelText('Máximo de escolhas');
    expect(minimo).toHaveAttribute('min', '0');
    expect(minimo).toHaveAttribute('step', '1');
    expect(maximo).toHaveAttribute('min', '1');
    expect(maximo).toHaveAttribute('step', '1');
    expect(secao().getByRole('form').querySelector('fieldset[name="opcoes"]')).toHaveAttribute('tabindex', '-1');
  });

  it('não envia opção sem nome e mostra o erro nela', async () => {
    const fetchSimulado = await abrirTela(cardapioVazio);

    await userEvent.click(botao('Novo grupo de opções'));
    await userEvent.type(formulario().getByLabelText('Nome do grupo'), 'Molhos');
    await userEvent.click(botao('Criar grupo'));

    const campo = opcaoDoFormulario(1).getByLabelText('Nome da opção');
    expect(campo).toHaveAccessibleDescription('Informe o nome da opção.');
    expect(campo).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('envia o preço digitado em reais como centavos e mostra o grupo criado na lista', async () => {
    const criado: GrupoOpcoes = {
      id: '65f1a2b3c4d5e6f708192d03',
      nome: 'Molhos',
      minimo: 0,
      maximo: 2,
      opcoes: [
        { id: '65f1a2b3c4d5e6f708192e21', nome: 'Barbecue', precoAdicional: 250, esgotada: false },
        { id: '65f1a2b3c4d5e6f708192e22', nome: 'Alho', precoAdicional: 0, esgotada: true },
      ],
      quantidadeProdutos: 0,
    };
    const fetchSimulado = await abrirTela(cardapioPreenchido, [201, criado]);

    await userEvent.click(botao('Novo grupo de opções'));
    await userEvent.type(formulario().getByLabelText('Nome do grupo'), 'Molhos');
    await userEvent.clear(formulario().getByLabelText('Máximo de escolhas'));
    await userEvent.type(formulario().getByLabelText('Máximo de escolhas'), '2');
    await userEvent.type(opcaoDoFormulario(1).getByLabelText('Nome da opção'), 'Barbecue');
    await userEvent.type(opcaoDoFormulario(1).getByLabelText('Preço adicional (R$)'), '250');
    expect(opcaoDoFormulario(1).getByLabelText('Preço adicional (R$)')).toHaveValue('R$ 2,50');
    await userEvent.click(botao('Adicionar opção'));
    expect(opcaoDoFormulario(2).getByLabelText('Nome da opção')).toHaveFocus();
    await userEvent.type(opcaoDoFormulario(2).getByLabelText('Nome da opção'), 'Alho');
    await userEvent.click(opcaoDoFormulario(2).getByLabelText('Esgotada'));
    await userEvent.click(botao('Criar grupo'));

    expect(await secao().findByRole('listitem', { name: 'Molhos' })).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 2)).toEqual({
      metodo: 'POST',
      caminho: '/api/painel/cardapio/grupos-opcoes',
      corpo: {
        nome: 'Molhos',
        minimo: 0,
        maximo: 2,
        opcoes: [
          { nome: 'Barbecue', precoAdicional: 250, esgotada: false },
          { nome: 'Alho', precoAdicional: 0, esgotada: true },
        ],
      },
    });
    expect(nomesDosGrupos()).toEqual(['Adicionais', 'Molhos', 'Ponto da carne']);
    expect(secao().queryByRole('form')).toBeNull();
    expect(anuncio()).toHaveTextContent('Molhos foi criado.');
    expect(botao('Novo grupo de opções')).toHaveFocus();
  });

  it('cancelar fecha o formulário sem chamar a API e devolve o foco', async () => {
    const fetchSimulado = await abrirTela(cardapioVazio);

    await userEvent.click(botao('Novo grupo de opções'));
    await userEvent.click(botao('Cancelar'));

    expect(secao().queryByRole('form')).toBeNull();
    expect(botao('Novo grupo de opções')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('mostra na opção o detalhe de VALIDACAO devolvido pela API e a mensagem no topo', async () => {
    const erro = {
      ...respostaErro('VALIDACAO', 'Confira os campos informados.'),
      detalhes: [{ campo: 'opcoes.0.nome', mensagem: 'Nome recusado pela API.' }],
    };
    await abrirTela(cardapioVazio, [400, erro]);

    await userEvent.click(botao('Novo grupo de opções'));
    await userEvent.type(formulario().getByLabelText('Nome do grupo'), 'Molhos');
    await userEvent.type(opcaoDoFormulario(1).getByLabelText('Nome da opção'), 'X{Enter}');

    expect(await formulario().findByRole('alert')).toHaveTextContent('Confira os campos informados.');
    expect(opcaoDoFormulario(1).getByLabelText('Nome da opção')).toHaveAccessibleDescription(
      'Nome recusado pela API.',
    );
  });
});

describe('TelaCardapio: editar grupo', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('envia as opções na ordem da tela, as existentes com id e a nova sem', async () => {
    const salvo: GrupoOpcoes = {
      ...grupoAdicionais,
      nome: 'Adicionais da casa',
      opcoes: [
        { ...cheddar, precoAdicional: 300 },
        { id: '65f1a2b3c4d5e6f708192e03', nome: 'Ovo', precoAdicional: 200, esgotada: false },
      ],
    };
    const fetchSimulado = await abrirTela(cardapioPreenchido, [200, salvo]);

    await userEvent.click(botao('Editar Adicionais'));
    expect(formulario().getByLabelText('Nome do grupo')).toHaveValue('Adicionais');
    expect(opcaoDoFormulario(2).getByLabelText('Preço adicional (R$)')).toHaveValue('R$ 3,50');
    expect(opcaoDoFormulario(2).getByLabelText('Esgotada')).toBeChecked();

    await userEvent.type(formulario().getByLabelText('Nome do grupo'), ' da casa');
    await userEvent.click(opcaoDoFormulario(2).getByRole('button', { name: 'Subir Cheddar' }));
    expect(opcaoDoFormulario(1).getByRole('button', { name: 'Descer Cheddar' })).toBeInTheDocument();
    expect(formulario().getByRole('button', { name: 'Subir Cheddar' })).toHaveFocus();
    await userEvent.clear(opcaoDoFormulario(1).getByLabelText('Preço adicional (R$)'));
    await userEvent.type(opcaoDoFormulario(1).getByLabelText('Preço adicional (R$)'), '300');
    await userEvent.click(opcaoDoFormulario(1).getByLabelText('Esgotada'));
    await userEvent.click(formulario().getByRole('button', { name: 'Remover Bacon' }));
    expect(formulario().getByRole('group', { name: 'Opções' })).toHaveFocus();
    await userEvent.click(botao('Adicionar opção'));
    await userEvent.type(opcaoDoFormulario(2).getByLabelText('Nome da opção'), 'Ovo');
    await userEvent.type(opcaoDoFormulario(2).getByLabelText('Preço adicional (R$)'), '200');
    await userEvent.click(botao('Salvar grupo'));

    expect(await secao().findByRole('listitem', { name: 'Adicionais da casa' })).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 2)).toEqual({
      metodo: 'PUT',
      caminho: `/api/painel/cardapio/grupos-opcoes/${grupoAdicionais.id}`,
      corpo: {
        nome: 'Adicionais da casa',
        minimo: 0,
        maximo: 3,
        opcoes: [
          { id: cheddar.id, nome: 'Cheddar', precoAdicional: 300, esgotada: false },
          { nome: 'Ovo', precoAdicional: 200, esgotada: false },
        ],
      },
    });
    expect(anuncio()).toHaveTextContent('Grupo salvo: Adicionais da casa.');
    expect(botao('Editar Adicionais da casa')).toHaveFocus();
  });

  it('pelo teclado desce a primeira opção; na ponta, o botão fica travado', async () => {
    await abrirTela(cardapioPreenchido);

    await userEvent.click(botao('Editar Ponto da carne'));

    expect(opcaoDoFormulario(1).getByRole('button', { name: 'Subir Mal passada' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    opcaoDoFormulario(1).getByRole('button', { name: 'Descer Mal passada' }).focus();
    await userEvent.keyboard('{Enter}');

    expect(opcaoDoFormulario(2).getByLabelText('Nome da opção')).toHaveValue('Mal passada');
    expect(formulario().getByRole('button', { name: 'Descer Mal passada' })).toHaveFocus();
    expect(formulario().getByRole('button', { name: 'Descer Mal passada' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('remover a última opção é recusado pelo contrato, no grupo de opções', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido);

    await userEvent.click(botao('Editar Adicionais'));
    await userEvent.click(formulario().getByRole('button', { name: 'Remover Bacon' }));
    await userEvent.click(formulario().getByRole('button', { name: 'Remover Cheddar' }));
    await userEvent.click(botao('Salvar grupo'));

    const opcoes = formulario().getByRole('group', { name: 'Opções' });
    expect(opcoes).toHaveAccessibleDescription('O grupo precisa de pelo menos uma opção.');
    expect(opcoes).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('com 50 opções, não deixa adicionar outra e diz o limite', async () => {
    const opcoes = Array.from({ length: 50 }, (_item, indice) => ({
      id: `65f1a2b3c4d5e6f7081930${String(indice).padStart(2, '0')}`,
      nome: `Opção ${indice + 1}`,
      precoAdicional: 0,
      esgotada: false,
    }));
    await abrirTela({ ...cardapioVazio, gruposOpcoes: [{ ...grupoAdicionais, opcoes }] });

    await userEvent.click(botao('Editar Adicionais'));

    expect(botao('Adicionar opção')).toBeDisabled();
    expect(formulario().getByText('Até 50 opções por grupo.')).toBeInTheDocument();
    await userEvent.click(formulario().getByRole('button', { name: 'Remover Opção 50' }));
    expect(botao('Adicionar opção')).toBeEnabled();
    expect(formulario().queryByText('Até 50 opções por grupo.')).toBeNull();
  });

  it('OPCAO_NAO_ENCONTRADA fica no topo do formulário, que continua aberto', async () => {
    await abrirTela(cardapioPreenchido, [404, respostaErro('OPCAO_NAO_ENCONTRADA', 'Uma das opções não existe mais.')]);

    await userEvent.click(botao('Editar Adicionais'));
    await userEvent.click(botao('Salvar grupo'));

    expect(await formulario().findByRole('alert')).toHaveTextContent('Uma das opções não existe mais.');
    expect(formulario().getByLabelText('Nome do grupo')).toHaveValue('Adicionais');
  });

  it('cancelar a edição não chama a API e devolve o foco ao botão', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido);

    await userEvent.click(botao('Editar Adicionais'));
    await userEvent.type(formulario().getByLabelText('Nome do grupo'), ' extras');
    await userEvent.click(botao('Cancelar'));

    expect(within(cartao('Adicionais')).getByText('Bacon')).toBeInTheDocument();
    expect(botao('Editar Adicionais')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });
});

describe('TelaCardapio: excluir grupo', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('grupo usado em produtos: a confirmação diz em quantos, e a exclusão o tira da lista', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido, [204]);

    await userEvent.click(botao('Excluir Adicionais'));

    expect(within(cartao('Adicionais')).getByText('Adicionais está em 1 produto e sai dele. Excluir mesmo assim?')).toBeInTheDocument();
    expect(botao('Cancelar')).toHaveFocus();
    await userEvent.click(botao('Confirmar exclusão'));

    expect(await secao().findByText('Adicionais foi excluído.')).toBeInTheDocument();
    expect(requisicao(fetchSimulado, 2)).toMatchObject({
      metodo: 'DELETE',
      caminho: `/api/painel/cardapio/grupos-opcoes/${grupoAdicionais.id}`,
    });
    expect(nomesDosGrupos()).toEqual(['Ponto da carne']);
    const titulo = secao().getByRole('heading', { name: 'Grupos de opções' });
    expect(titulo).toHaveFocus();
    // O título recebe o foco, mas não vira uma parada a mais do Tab.
    expect(titulo).toHaveAttribute('tabindex', '-1');
  });

  it('grupo em vários produtos usa o plural', async () => {
    await abrirTela({ ...cardapioPreenchido, gruposOpcoes: [{ ...grupoAdicionais, quantidadeProdutos: 4 }] });

    await userEvent.click(botao('Excluir Adicionais'));

    expect(secao().getByText('Adicionais está em 4 produtos e sai deles. Excluir mesmo assim?')).toBeInTheDocument();
  });

  it('grupo fora de produto pergunta só se pode excluir; desistir devolve o foco', async () => {
    const fetchSimulado = await abrirTela(cardapioPreenchido);

    await userEvent.click(botao('Excluir Ponto da carne'));
    expect(secao().getByText('Excluir este grupo?')).toBeInTheDocument();
    await userEvent.click(botao('Cancelar'));

    expect(botao('Excluir Ponto da carne')).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('a exclusão recusada mostra a mensagem, mantém o grupo e devolve o foco', async () => {
    await abrirTela(cardapioPreenchido, [404, respostaErro('GRUPO_OPCOES_NAO_ENCONTRADO', 'Esse grupo não existe mais.')]);

    await userEvent.click(botao('Excluir Ponto da carne'));
    await userEvent.click(botao('Confirmar exclusão'));

    expect(await secao().findByRole('alert')).toHaveTextContent('Esse grupo não existe mais.');
    expect(nomesDosGrupos()).toEqual(['Adicionais', 'Ponto da carne']);
    expect(botao('Excluir Ponto da carne')).toHaveFocus();
  });
});
