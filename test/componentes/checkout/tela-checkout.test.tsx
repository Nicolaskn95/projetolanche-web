import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { linhaDoItem, novoCarrinho } from '@/carrinho/carrinho';
import { ProvedorCarrinho } from '@/carrinho/provedor-carrinho';
import { TelaCheckout } from '@/componentes/checkout/tela-checkout';
import type { EnderecoEntrega } from '@/contratos';

import { chamadaFeita, configurarBaseApi, FALHA_DE_REDE, simularRespostasApi, URL_API_TESTE, type RespostaSimulada } from '../../apoio/api';
import { renderizarNaLoja } from '../../apoio/carrinho';
import { cardapioLancheDoZe, produtoRefrigerante, produtoXBurguer } from '../../apoio/cardapio-publico';
import {
  consultaCentroAtendido,
  consultaEscolherBairro,
  consultaNaoAtendido,
  zonaCentro,
  zonaMooca,
} from '../../apoio/entregas';

const CHAVE = '3b241101-e2bb-4255-8caf-4136c566a962';

const enderecoLembrado: EnderecoEntrega = {
  cep: '03101000',
  logradouro: 'Rua da Mooca',
  numero: '250',
  complemento: 'fundos',
  pontoReferencia: null,
  bairro: 'Mooca',
  cidade: 'São Paulo',
  uf: 'SP',
};

type Usuario = ReturnType<typeof userEvent.setup>;

/** Carrinho com dois refrigerantes: subtotal de R$ 12,00. */
function guardarCarrinho(slug: string) {
  const linha = { ...linhaDoItem(produtoRefrigerante, {}, 'refri'), quantidade: 2 };
  localStorage.setItem(`projetolanche:carrinho:${slug}`, JSON.stringify({ ...novoCarrinho(CHAVE), itens: [linha] }));
}

function guardarCliente(slug: string, enderecos: readonly EnderecoEntrega[] = []) {
  localStorage.setItem(
    `projetolanche:cliente:${slug}`,
    JSON.stringify({ versao: 1, nome: 'Ana Souza', whatsapp: '11987654321', enderecos }),
  );
}

function abrirCheckout(slug = 'lanche-do-ze') {
  const usuario = userEvent.setup();
  renderizarNaLoja(<TelaCheckout loja={{ ...cardapioLancheDoZe.loja, slug }} />, slug);
  return usuario;
}

async function identificar(usuario: Usuario, nome = 'Ana Souza', whatsapp = '11987654321') {
  await usuario.type(screen.getByLabelText('Nome'), nome);
  await usuario.type(screen.getByLabelText('WhatsApp'), whatsapp);
  await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
}

async function escolherDelivery(usuario: Usuario) {
  await usuario.click(screen.getByRole('radio', { name: /Delivery/u }));
}

async function digitarCep(usuario: Usuario, cep = '01001000') {
  await usuario.type(screen.getByLabelText('CEP'), cep);
}

function total() {
  return screen.getByRole('status', { name: 'Total' });
}

function urlsChamadas(fetchSimulado: ReturnType<typeof simularRespostasApi>) {
  return fetchSimulado.mock.calls.map((_chamada, indice) => chamadaFeita(fetchSimulado, indice).url);
}

describe('checkout: identificação (RF04)', () => {
  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho('lanche-do-ze');
  });

  it('no servidor não há aparelho: o HTML mostra que está carregando, e não um carrinho vazio', () => {
    const html = renderToString(
      <ProvedorCarrinho slug="lanche-do-ze">
        <TelaCheckout loja={cardapioLancheDoZe.loja} />
      </ProvedorCarrinho>,
    );

    expect(html).toContain('Carregando seu pedido');
    expect(html).not.toContain('carrinho está vazio');
  });

  it('com o carrinho vazio, convida a voltar ao cardápio', () => {
    localStorage.clear();
    abrirCheckout();

    expect(screen.getByText(/Seu carrinho está vazio/u)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Voltar ao cardápio' })).toHaveAttribute('href', '/lanche-do-ze');
    expect(screen.queryByLabelText('Nome')).toBeNull();
  });

  it('não avança sem nome e WhatsApp válidos pelo contrato', async () => {
    const usuario = abrirCheckout();

    await identificar(usuario, 'A', '1198765');

    expect(screen.getByLabelText('Nome')).toHaveAccessibleDescription('Informe seu nome.');
    expect(screen.getByLabelText('WhatsApp')).toHaveAccessibleDescription(/Telefone inválido/u);
    expect(screen.queryByRole('radio', { name: /Delivery/u })).toBeNull();
  });

  it('com nome e WhatsApp válidos, avança para a entrega, com o foco nela', async () => {
    const usuario = abrirCheckout();
    expect(document.body).toHaveFocus();

    await identificar(usuario, 'Ana Souza', '(11) 98765-4321');

    expect(screen.getByText('Ana Souza')).toBeVisible();
    expect(screen.getByText('(11) 98765-4321')).toBeVisible();
    expect(screen.getByRole('radio', { name: /Retirada no local/u })).toHaveFocus();
    expect(screen.getByRole('radio', { name: /Delivery/u })).toBeVisible();
  });

  it('alterar os dados volta ao formulário com o que foi digitado e esconde a entrega', async () => {
    const usuario = abrirCheckout();
    await identificar(usuario);

    await usuario.click(screen.getByRole('button', { name: 'Alterar seus dados' }));

    expect(screen.getByLabelText('Nome')).toHaveValue('Ana Souza');
    expect(screen.getByLabelText('Nome')).toHaveFocus();
    expect(screen.queryByRole('radio', { name: /Delivery/u })).toBeNull();
  });

  it('com nome e WhatsApp lembrados nesta loja, eles já vêm preenchidos (E2-7)', () => {
    guardarCliente('lanche-do-ze');

    abrirCheckout();

    expect(screen.getByLabelText('Nome')).toHaveValue('Ana Souza');
    expect(screen.getByLabelText('WhatsApp')).toHaveValue('(11) 98765-4321');
  });

  it('os dados lembrados numa loja não aparecem em outra (E2-7)', () => {
    guardarCliente('lanche-do-ze');
    guardarCarrinho('pastel-da-ana');

    abrirCheckout('pastel-da-ana');

    expect(screen.getByLabelText('Nome')).toHaveValue('');
    expect(screen.getByLabelText('WhatsApp')).toHaveValue('');
  });
});

describe('checkout: entrega (RF05, RF16, RF20)', () => {
  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho('lanche-do-ze');
  });

  async function ateAEntrega(...respostas: RespostaSimulada[]) {
    const fetchSimulado = simularRespostasApi(...respostas);
    const usuario = abrirCheckout();
    await identificar(usuario);
    return { usuario, fetchSimulado };
  }

  it('Retirada e Delivery aparecem em toda loja, sem nada marcado e sem taxa no total (E2-8)', async () => {
    await ateAEntrega();

    expect(screen.getByRole('radio', { name: /Retirada no local/u })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: /Delivery/u })).not.toBeChecked();
    expect(total()).toHaveTextContent('R$ 12,00');
  });

  it('pede a escolha do tipo antes de continuar', async () => {
    const { usuario } = await ateAEntrega();

    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(screen.getByText('Escolha entre retirar na loja e receber em casa.')).toBeVisible();
  });

  it('CEP atendido preenche rua e bairro e põe a taxa do servidor no total; trocar para Retirada tira a taxa (RF05, RF16)', async () => {
    const { usuario, fetchSimulado } = await ateAEntrega([200, consultaCentroAtendido]);
    await escolherDelivery(usuario);
    expect(screen.getByRole('status', { name: 'Taxa de entrega' })).toHaveTextContent('A calcular');

    await digitarCep(usuario, '01001-000');

    expect(chamadaFeita(fetchSimulado).url).toBe(`${URL_API_TESTE}/api/publico/lojas/lanche-do-ze/entrega/cep/01001000`);
    expect(screen.getByLabelText('Rua')).toHaveValue('Praça da Sé');
    expect(screen.getByText('Centro, São Paulo - SP')).toBeVisible();
    expect(screen.getByRole('status', { name: 'Taxa de entrega' })).toHaveTextContent('R$ 5,00');
    expect(total()).toHaveTextContent('R$ 17,00');

    await usuario.click(screen.getByRole('radio', { name: /Retirada no local/u }));
    expect(total()).toHaveTextContent('R$ 12,00');
    expect(screen.queryByRole('status', { name: 'Taxa de entrega' })).toBeNull();

    await escolherDelivery(usuario);
    expect(total()).toHaveTextContent('R$ 17,00');
  });

  it('só consulta o CEP com os 8 dígitos', async () => {
    const { usuario, fetchSimulado } = await ateAEntrega();
    await escolherDelivery(usuario);

    await digitarCep(usuario, '0100100');

    expect(fetchSimulado).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Rua')).toBeNull();
  });

  it('conclui o Delivery com o número e mostra o endereço escolhido', async () => {
    const { usuario } = await ateAEntrega([200, consultaCentroAtendido]);
    await escolherDelivery(usuario);
    await digitarCep(usuario);

    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByLabelText('Número')).toHaveAccessibleDescription('Informe o número.');

    await usuario.type(screen.getByLabelText('Número'), '10');
    await usuario.type(screen.getByLabelText(/Complemento/u), 'apto 3');
    await usuario.type(screen.getByLabelText(/Ponto de referência/u), 'Em frente à catedral');
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(screen.getByText('Praça da Sé, 10, apto 3')).toBeVisible();
    expect(screen.getByText('Centro, São Paulo')).toBeVisible();
    expect(screen.queryByLabelText('CEP')).toBeNull();
    expect(total()).toHaveTextContent('R$ 17,00');
  });

  it('conclui a Retirada e permite alterar a entrega depois', async () => {
    const { usuario } = await ateAEntrega();
    await usuario.click(screen.getByRole('radio', { name: /Retirada no local/u }));

    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByText('Você retira o pedido na loja.')).toBeVisible();

    await usuario.click(screen.getByRole('button', { name: 'Alterar a entrega' }));
    expect(screen.getByRole('radio', { name: /Retirada no local/u })).toBeChecked();
  });

  it('escolher_bairro mostra a lista de bairros atendidos e deixa concluir com a taxa do bairro (RF16)', async () => {
    const { usuario, fetchSimulado } = await ateAEntrega([200, consultaEscolherBairro], [200, { bairros: [zonaCentro, zonaMooca] }]);
    await escolherDelivery(usuario);
    await digitarCep(usuario);

    expect(chamadaFeita(fetchSimulado, 1).url).toBe(`${URL_API_TESTE}/api/publico/lojas/lanche-do-ze/entrega/bairros`);
    expect(screen.getByLabelText('Bairro')).toHaveValue('');
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByLabelText('Bairro')).toHaveAccessibleDescription(/Informe o bairro/u);

    await usuario.selectOptions(screen.getByLabelText('Bairro'), screen.getByRole('option', { name: /^Centro, São Paulo \(R\$\s5,00\)$/u }));
    await usuario.type(screen.getByLabelText('Rua'), 'Rua Um');
    await usuario.type(screen.getByLabelText('Número'), '5');
    expect(total()).toHaveTextContent('R$ 17,00');

    await usuario.selectOptions(screen.getByLabelText('Bairro'), screen.getByRole('option', { name: 'Mooca, São Paulo (entrega grátis)' }));
    expect(screen.getByRole('status', { name: 'Taxa de entrega' })).toHaveTextContent('Grátis');
    expect(total()).toHaveTextContent('R$ 12,00');

    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByText('Rua Um, 5')).toBeVisible();
    expect(screen.getByText('Mooca, São Paulo')).toBeVisible();
  });

  it('nao_atendido bloqueia o Delivery e oferece a Retirada (RF20)', async () => {
    const { usuario } = await ateAEntrega([200, consultaNaoAtendido]);
    await escolherDelivery(usuario);
    await digitarCep(usuario);

    expect(screen.getByText(/A loja não entrega neste endereço/u)).toBeVisible();
    expect(screen.queryByLabelText('Rua')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();

    await usuario.click(screen.getByRole('button', { name: 'Retirar na loja' }));
    expect(screen.getByRole('radio', { name: /Retirada no local/u })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeVisible();
  });

  it('a loja sem nenhum bairro atendido também bloqueia o Delivery (RF11)', async () => {
    const { usuario } = await ateAEntrega([200, consultaEscolherBairro], [200, { bairros: [] }]);
    await escolherDelivery(usuario);
    await digitarCep(usuario);

    expect(screen.getByText(/A loja não entrega neste endereço/u)).toBeVisible();
  });

  it('com falha na consulta, mostra o motivo e tenta de novo com o mesmo CEP', async () => {
    const { usuario, fetchSimulado } = await ateAEntrega(FALHA_DE_REDE, [200, consultaCentroAtendido]);
    await escolherDelivery(usuario);
    await digitarCep(usuario);

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível concluir agora.');
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(chamadaFeita(fetchSimulado, 1).url).toContain('/entrega/cep/01001000');
    expect(screen.getByLabelText('Rua')).toHaveValue('Praça da Sé');
  });

  it('mostra que está buscando o CEP enquanto o servidor não responde', async () => {
    let responder: (resposta: Response) => void = () => {};
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolver) => { responder = resolver; })));
    const usuario = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);

    await digitarCep(usuario);

    expect(screen.getByText('Buscando o endereço do CEP…')).toBeVisible();
    responder(new Response(JSON.stringify(consultaCentroAtendido), { status: 200 }));
    expect(await screen.findByLabelText('Rua')).toHaveValue('Praça da Sé');
  });

  it('apagar um dígito do CEP descarta o endereço achado', async () => {
    const { usuario } = await ateAEntrega([200, consultaCentroAtendido]);
    await escolherDelivery(usuario);
    await digitarCep(usuario);

    await usuario.type(screen.getByLabelText('CEP'), '{Backspace}');

    expect(screen.queryByLabelText('Rua')).toBeNull();
    expect(screen.getByRole('status', { name: 'Taxa de entrega' })).toHaveTextContent('A calcular');
  });
});

describe('checkout: endereços lembrados (RF16, E2-1 revista)', () => {
  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho('lanche-do-ze');
  });

  async function ateOsLembrados(...respostas: RespostaSimulada[]) {
    guardarCliente('lanche-do-ze', [enderecoLembrado]);
    const fetchSimulado = simularRespostasApi(...respostas);
    const usuario = abrirCheckout();
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    await escolherDelivery(usuario);
    return { usuario, fetchSimulado };
  }

  function opcaoLembrada() {
    return screen.getByRole('radio', { name: /Rua da Mooca, 250, fundos/u });
  }

  it('aparecem para escolher no Delivery daquela loja, junto de outro endereço', async () => {
    await ateOsLembrados();

    expect(opcaoLembrada()).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Outro endereço' })).not.toBeChecked();
    expect(screen.queryByLabelText('CEP')).toBeNull();
  });

  it('não aparecem no Delivery de outra loja', async () => {
    guardarCliente('lanche-do-ze', [enderecoLembrado]);
    guardarCarrinho('pastel-da-ana');
    const usuario = abrirCheckout('pastel-da-ana');
    await identificar(usuario);
    await escolherDelivery(usuario);

    expect(screen.queryByRole('radio', { name: /Rua da Mooca/u })).toBeNull();
    expect(screen.queryByRole('radio', { name: 'Outro endereço' })).toBeNull();
    expect(screen.getByLabelText('CEP')).toBeVisible();
  });

  it('escolher um preenche o formulário e consulta o CEP guardado; a taxa é a do servidor', async () => {
    const atendidoNaMooca = {
      situacao: 'atendido',
      endereco: { cep: '03101000', logradouro: 'Rua da Mooca (atualizada)', bairro: 'Mooca', cidade: 'São Paulo', uf: 'SP' },
      zona: { ...zonaMooca, taxa: 350 },
    };
    const { usuario, fetchSimulado } = await ateOsLembrados([200, atendidoNaMooca]);

    await usuario.click(opcaoLembrada());

    expect(urlsChamadas(fetchSimulado)).toEqual([`${URL_API_TESTE}/api/publico/lojas/lanche-do-ze/entrega/cep/03101000`]);
    expect(screen.getByLabelText('CEP')).toHaveValue('03101-000');
    expect(screen.getByLabelText('Rua')).toHaveValue('Rua da Mooca (atualizada)');
    expect(screen.getByLabelText('Número')).toHaveValue('250');
    expect(screen.getByLabelText(/Complemento/u)).toHaveValue('fundos');
    expect(screen.getByRole('status', { name: 'Taxa de entrega' })).toHaveTextContent('R$ 3,50');
    expect(total()).toHaveTextContent('R$ 15,50');
  });

  it('com escolher_bairro, o bairro guardado já vem marcado e a taxa é a do item da lista', async () => {
    const { usuario } = await ateOsLembrados([200, consultaEscolherBairro], [200, { bairros: [zonaCentro, { ...zonaMooca, taxa: 800 }] }]);

    await usuario.click(opcaoLembrada());

    expect(screen.getByLabelText('Bairro')).toHaveDisplayValue(/^Mooca, São Paulo \(R\$\s8,00\)$/u);
    expect(screen.getByLabelText('Rua')).toHaveValue('Rua da Mooca');
    expect(total()).toHaveTextContent('R$ 20,00');
  });

  it('tentar de novo depois de uma falha mantém o endereço lembrado e marca o bairro dele', async () => {
    const { usuario } = await ateOsLembrados(FALHA_DE_REDE, [200, consultaEscolherBairro], [200, { bairros: [zonaCentro, zonaMooca] }]);
    await usuario.click(opcaoLembrada());

    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByLabelText('Bairro')).toHaveDisplayValue('Mooca, São Paulo (entrega grátis)');
    expect(opcaoLembrada()).toBeChecked();
  });

  it('nao_atendido bloqueia o Delivery também para o endereço lembrado (RF20)', async () => {
    const { usuario } = await ateOsLembrados([200, consultaNaoAtendido]);

    await usuario.click(opcaoLembrada());

    expect(screen.getByText(/A loja não entrega neste endereço/u)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
  });

  it('outro endereço começa do CEP vazio, mesmo depois de escolher um lembrado', async () => {
    const { usuario } = await ateOsLembrados([200, consultaCentroAtendido]);
    await usuario.click(opcaoLembrada());

    await usuario.click(screen.getByRole('radio', { name: 'Outro endereço' }));

    expect(screen.getByLabelText('CEP')).toHaveValue('');
    expect(screen.queryByLabelText('Rua')).toBeNull();
  });

  it('nenhuma chamada à API leva o endereço lembrado, só o CEP', async () => {
    const { usuario, fetchSimulado } = await ateOsLembrados([200, consultaEscolherBairro], [200, { bairros: [zonaMooca] }]);

    await usuario.click(opcaoLembrada());
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    for (const indice of [0, 1]) {
      const { url, opcoes } = chamadaFeita(fetchSimulado, indice);
      expect(opcoes.body).toBeUndefined();
      expect(url).not.toMatch(/Mooca|250|fundos/u);
    }
  });

  it('com o armazenamento do registro falhando, o checkout segue com o CEP digitado', async () => {
    const lerOriginal = Storage.prototype.getItem;
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (this: Storage, chave: string) {
      if (chave.startsWith('projetolanche:cliente:')) {
        throw new Error('SecurityError');
      }
      return lerOriginal.call(this, chave);
    });
    simularRespostasApi([200, consultaCentroAtendido]);
    const usuario = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);

    await digitarCep(usuario);

    expect(screen.getByLabelText('Rua')).toHaveValue('Praça da Sé');
  });
});

describe('checkout: resumo', () => {
  beforeEach(() => {
    guardarCarrinho('lanche-do-ze');
  });

  it('mostra os itens, o subtotal e o total como estimativa', () => {
    abrirCheckout();

    const resumo = screen.getByRole('region', { name: 'Resumo do pedido' });
    expect(within(resumo).getByText('2× Refrigerante lata')).toBeVisible();
    expect(within(resumo).getByRole('status', { name: 'Subtotal' })).toHaveTextContent('R$ 12,00');
    expect(total()).toHaveTextContent('R$ 12,00');
    expect(within(resumo).getByText(/Estimativa/u)).toBeVisible();
  });

  it('mostra as opções escolhidas de cada item, quando há', () => {
    const lanche = linhaDoItem(produtoXBurguer, { [produtoXBurguer.gruposOpcoes[0].id]: [produtoXBurguer.gruposOpcoes[0].opcoes[1].id] }, 'lanche');
    localStorage.setItem('projetolanche:carrinho:lanche-do-ze', JSON.stringify({ ...novoCarrinho(CHAVE), itens: [lanche] }));

    abrirCheckout();

    expect(screen.getByText('Bem passado')).toBeVisible();
  });

  it('numera os passos na ordem em que o cliente preenche', () => {
    abrirCheckout();

    expect(screen.getByRole('heading', { name: 'Seus dados' })).toHaveTextContent(/^1Seus dados$/u);
    expect(screen.getByRole('heading', { name: 'Entrega' })).toHaveTextContent(/^2Entrega$/u);
  });
});
