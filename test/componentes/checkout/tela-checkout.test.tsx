import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { linhaDoItem, novoCarrinho } from '@/carrinho/carrinho';
import { ProvedorCarrinho } from '@/carrinho/provedor-carrinho';
import { TelaCheckout } from '@/componentes/checkout/tela-checkout';
import type { EnderecoEntrega, LojaPublica } from '@/contratos';

import { chamadaFeita, configurarBaseApi, FALHA_DE_REDE, simularRespostasApi, URL_API_TESTE, type RespostaSimulada } from '../../apoio/api';
import { renderizarNaLoja } from '../../apoio/carrinho';
import { cardapioFechadoSemLogo, cardapioLancheDoZe, produtoRefrigerante, produtoXBurguer } from '../../apoio/cardapio-publico';
import {
  consultaCentroAtendido,
  consultaEscolherBairro,
  consultaNaoAtendido,
  zonaCentro,
  zonaMooca,
} from '../../apoio/entregas';
import { roteadorSimulado } from '../../apoio/navegacao';
import { gerarCpfValido } from '../../apoio/cpf';
import { pedidoCriado, TOKEN_ACOMPANHAMENTO } from '../../apoio/pedidos';
import { respostaErro } from '../../apoio/autenticacao';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);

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

function abrirCheckout(slug = 'lanche-do-ze', loja: Partial<LojaPublica> = {}) {
  const usuario = userEvent.setup();
  renderizarNaLoja(<TelaCheckout loja={{ ...cardapioLancheDoZe.loja, slug, ...loja }} />, slug);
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

describe('checkout: aviso de mensagens (RNF09, E4-6 b)', () => {
  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho('lanche-do-ze');
  });

  it('a frase aparece antes do botão de finalizar, sem caixa de confirmação', () => {
    abrirCheckout();

    const aviso = screen.getByText('Você vai receber mensagens sobre este pedido no WhatsApp informado.');
    const botao = screen.getByRole('button', { name: 'Finalizar pedido' });

    expect(aviso).toBeVisible();
    expect(aviso.compareDocumentPosition(botao) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('com o WhatsApp da loja desconectado a frase não aparece, e o link da política continua (R6-10)', () => {
    abrirCheckout('lanche-do-ze', { whatsappConectado: false });

    expect(screen.queryByText(/Você vai receber mensagens/u)).toBeNull();
    expect(screen.getByRole('link', { name: 'Política de privacidade' })).toBeVisible();
  });

  it('o link da política também aparece antes do botão, apontando para a página da loja (RNF09)', () => {
    abrirCheckout();

    const link = screen.getByRole('link', { name: 'Política de privacidade' });
    const botao = screen.getByRole('button', { name: 'Finalizar pedido' });

    expect(link).toHaveAttribute('href', '/lanche-do-ze/privacidade');
    expect(link.compareDocumentPosition(botao) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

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
    expect(screen.getByLabelText('Rua')).toHaveAttribute('readonly');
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
    expect(screen.getByLabelText('Número')).toHaveAccessibleDescription('Informe o número só com dígitos, ou marque "Sem número".');

    await usuario.type(screen.getByLabelText('Número'), '10');
    await usuario.type(screen.getByLabelText(/Complemento/u), 'apto 3');
    await usuario.type(screen.getByLabelText(/Ponto de referência/u), 'Em frente à catedral');
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(screen.getByText('Praça da Sé, 10, apto 3')).toBeVisible();
    expect(screen.getByText('Centro, São Paulo')).toBeVisible();
    expect(screen.queryByLabelText('CEP')).toBeNull();
    expect(total()).toHaveTextContent('R$ 17,00');
  });

  it('só aceita dígitos no número e, com "Sem número" marcado, conclui o endereço com S/N', async () => {
    const { usuario } = await ateAEntrega([200, consultaCentroAtendido]);
    await escolherDelivery(usuario);
    await digitarCep(usuario);

    await usuario.type(screen.getByLabelText('Número'), '1a2');
    expect(screen.getByLabelText('Número')).toHaveValue('12');
    await usuario.click(screen.getByRole('checkbox', { name: 'Sem número' }));
    expect(screen.getByLabelText('Número')).toBeDisabled();
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(screen.getByText('Praça da Sé, S/N')).toBeVisible();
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
    expect(screen.getByLabelText('Rua')).not.toHaveAttribute('readonly');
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

  it('outro CEP, sem rua: a rua do anterior sai e o cliente digita a nova (R6-14)', async () => {
    const semRua = { ...consultaCentroAtendido, endereco: { ...consultaCentroAtendido.endereco, logradouro: null } };
    const { usuario } = await ateAEntrega([200, consultaCentroAtendido], [200, semRua]);
    await escolherDelivery(usuario);
    await digitarCep(usuario);
    expect(await screen.findByLabelText('Rua')).toHaveValue('Praça da Sé');

    await usuario.type(screen.getByLabelText('CEP'), '{Backspace}1');

    expect(await screen.findByLabelText('Rua')).toHaveValue('');
    expect(screen.getByLabelText('Rua')).not.toHaveAttribute('readonly');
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

  it('endereço guardado com número fora do formato volta com o número vazio para corrigir', async () => {
    guardarCliente('lanche-do-ze', [{ ...enderecoLembrado, numero: '250-B' }]);
    simularRespostasApi([200, consultaCentroAtendido]);
    const usuario = abrirCheckout();
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    await escolherDelivery(usuario);

    await usuario.click(screen.getByRole('radio', { name: /Rua da Mooca, 250-B, fundos/u }));

    expect(screen.getByLabelText('Número')).toHaveValue('');
    expect(screen.getByRole('checkbox', { name: 'Sem número' })).not.toBeChecked();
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

describe('checkout: pagamento e envio (RF06, RF20, RF25, RNF10, seção 5.6)', () => {
  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho('lanche-do-ze');
    roteadorSimulado.replace.mockClear();
    roteadorSimulado.refresh.mockClear();
  });

  function botaoFinalizar() {
    return screen.getByRole('button', { name: 'Finalizar pedido' });
  }

  /** Identifica, conclui a Retirada e escolhe a forma de pagamento. */
  async function ateOPagamento(usuario: Usuario, forma: RegExp | null = /Cartão na entrega/u) {
    await identificar(usuario);
    await usuario.click(screen.getByRole('radio', { name: /Retirada no local/u }));
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    if (forma !== null) {
      await usuario.click(screen.getByRole('radio', { name: forma }));
    }
  }

  /** Identifica e conclui o Delivery na Praça da Sé, 10 (taxa de R$ 5,00). */
  async function ateOPagamentoNoDelivery(usuario: Usuario) {
    await identificar(usuario);
    await escolherDelivery(usuario);
    await digitarCep(usuario);
    await usuario.type(screen.getByLabelText('Número'), '10');
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    await usuario.click(screen.getByRole('radio', { name: /Cartão na entrega/u }));
  }

  function corpoEnviado(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) {
    return JSON.parse(String(chamadaFeita(fetchSimulado, indice).opcoes.body)) as Record<string, unknown>;
  }

  function carrinhoGuardado() {
    return JSON.parse(String(localStorage.getItem('projetolanche:carrinho:lanche-do-ze'))) as { chaveIdempotencia: string; itens: unknown[] };
  }

  function guardarDuasLinhas() {
    const lanche = linhaDoItem(produtoXBurguer, { [produtoXBurguer.gruposOpcoes[0].id]: [produtoXBurguer.gruposOpcoes[0].opcoes[0].id] }, 'lanche');
    const refri = linhaDoItem(produtoRefrigerante, {}, 'refri');
    localStorage.setItem('projetolanche:carrinho:lanche-do-ze', JSON.stringify({ ...novoCarrinho(CHAVE), itens: [lanche, refri] }));
  }

  it('o pagamento aparece depois da entrega, com Dinheiro e Cartão na entrega em toda loja (E2-8)', async () => {
    const usuario = abrirCheckout();
    expect(screen.getByText('Conclua a entrega para escolher o pagamento.')).toBeVisible();

    await ateOPagamento(usuario, null);

    expect(screen.getByRole('heading', { name: 'Pagamento' })).toHaveTextContent(/^3Pagamento$/u);
    expect(screen.getByRole('radio', { name: /Dinheiro/u })).toHaveFocus();
    expect(screen.getByRole('radio', { name: /Cartão na entrega/u })).not.toBeChecked();
    expect(screen.queryByRole('radio', { name: /PIX/u })).toBeNull();
  });

  it('com a loja conectada ao PIX, PIX Online é a terceira forma e não pede troco (RF06)', async () => {
    const usuario = abrirCheckout('lanche-do-ze', { pixDisponivel: true });
    await ateOPagamento(usuario, null);

    const formas = screen.getAllByRole('radio').map((rotulo) => rotulo.closest('label')?.textContent ?? '');
    expect(formas).toHaveLength(3);
    expect(formas[2]).toMatch(/PIX Online/u);

    await usuario.click(screen.getByRole('radio', { name: /PIX Online/u }));
    expect(screen.queryByLabelText('Troco para (opcional)')).toBeNull();
  });

  it('com PIX escolhido, envia só a forma pix', async () => {
    const fetchSimulado = simularRespostasApi([201, { ...pedidoCriado, status: 'aguardando_pagamento' }]);
    const usuario = abrirCheckout('lanche-do-ze', { pixDisponivel: true });
    await ateOPagamento(usuario, /PIX Online/u);

    await usuario.click(botaoFinalizar());

    expect(corpoEnviado(fetchSimulado, 0).pagamento).toEqual({ forma: 'pix' });
    expect(roteadorSimulado.replace).toHaveBeenCalledWith(`/lanche-do-ze/pedidos/${TOKEN_ACOMPANHAMENTO}`);
    expect(carrinhoGuardado().itens).toEqual([]);
  });

  it('PIX_INDISPONIVEL recarrega, tira a opção PIX, mostra a mensagem e o próximo envio usa a mesma chave', async () => {
    const fetchSimulado = simularRespostasApi(
      [422, respostaErro('PIX_INDISPONIVEL', 'Esta loja não está aceitando PIX agora. Escolha outra forma de pagamento.')],
      [201, pedidoCriado],
    );
    const usuario = abrirCheckout('lanche-do-ze', { pixDisponivel: true });
    await ateOPagamento(usuario, /PIX Online/u);

    await usuario.click(botaoFinalizar());

    expect(roteadorSimulado.refresh).toHaveBeenCalled();
    expect(screen.queryByRole('radio', { name: /PIX Online/u })).toBeNull();
    expect(screen.getByRole('radio', { name: /Dinheiro/u })).toBeVisible();
    expect(screen.getByText('Esta loja não está aceitando PIX agora. Escolha outra forma de pagamento.')).toBeVisible();

    expect(screen.getByRole('radio', { name: /Dinheiro/u })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: /Cartão na entrega/u })).not.toBeChecked();
    await usuario.click(botaoFinalizar());
    expect(screen.getByText('Escolha a forma de pagamento.')).toBeVisible();
    expect(fetchSimulado).toHaveBeenCalledTimes(1);

    await usuario.click(screen.getByRole('radio', { name: /Cartão na entrega/u }));
    await usuario.click(botaoFinalizar());

    expect(corpoEnviado(fetchSimulado, 1).chaveIdempotencia).toBe(CHAVE);
    expect(corpoEnviado(fetchSimulado, 1).pagamento).toEqual({ forma: 'cartao_entrega' });
  });

  it('PROVEDOR_PIX_INDISPONIVEL mantém tudo e "Tentar de novo" reenvia com a mesma chave; trocar a forma segue possível', async () => {
    const fetchSimulado = simularRespostasApi(
      [503, respostaErro('PROVEDOR_PIX_INDISPONIVEL', 'Não foi possível gerar o PIX agora. Tente de novo ou escolha outra forma de pagamento.')],
      [201, pedidoCriado],
    );
    const usuario = abrirCheckout('lanche-do-ze', { pixDisponivel: true });
    await ateOPagamento(usuario, /PIX Online/u);

    await usuario.click(botaoFinalizar());

    expect(screen.getByRole('alert')).toHaveTextContent(/Não foi possível gerar o PIX agora/u);
    expect(screen.getByRole('radio', { name: /PIX Online/u })).toBeChecked();
    expect(roteadorSimulado.refresh).not.toHaveBeenCalled();

    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(corpoEnviado(fetchSimulado, 1).chaveIdempotencia).toBe(CHAVE);
    expect(corpoEnviado(fetchSimulado, 1).pagamento).toEqual({ forma: 'pix' });
    expect(roteadorSimulado.replace).toHaveBeenCalled();
  });

  it('Dinheiro pede o troco como opcional; Cartão na entrega não pede nada', async () => {
    const usuario = abrirCheckout();
    await ateOPagamento(usuario, /Dinheiro/u);
    expect(screen.getByLabelText('Troco para (opcional)')).toBeVisible();

    await usuario.click(screen.getByRole('radio', { name: /Cartão na entrega/u }));

    expect(screen.queryByLabelText('Troco para (opcional)')).toBeNull();
  });

  it('sem forma de pagamento, pede a escolha e não envia', async () => {
    const fetchSimulado = simularRespostasApi();
    const usuario = abrirCheckout();
    await ateOPagamento(usuario, null);

    await usuario.click(botaoFinalizar());

    expect(screen.getByRole('alert')).toHaveTextContent('Escolha a forma de pagamento.');
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it('troco zero é recusado pelo contrato no campo, sem envio', async () => {
    const fetchSimulado = simularRespostasApi();
    const usuario = abrirCheckout();
    await ateOPagamento(usuario, /Dinheiro/u);

    await usuario.type(screen.getByLabelText('Troco para (opcional)'), '0');
    await usuario.click(botaoFinalizar());

    expect(screen.getByLabelText('Troco para (opcional)')).toHaveAccessibleDescription(/Informe para quanto precisa de troco/u);
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it('envia o pedido com a chave do carrinho, o cliente, os itens, a entrega e o troco em centavos', async () => {
    const fetchSimulado = simularRespostasApi([201, pedidoCriado]);
    const usuario = abrirCheckout();
    await ateOPagamento(usuario, /Dinheiro/u);

    await usuario.type(screen.getByLabelText('Troco para (opcional)'), '50,00');
    await usuario.click(botaoFinalizar());

    expect(chamadaFeita(fetchSimulado).url).toBe(`${URL_API_TESTE}/api/publico/lojas/lanche-do-ze/pedidos`);
    expect(corpoEnviado(fetchSimulado, 0)).toEqual({
      chaveIdempotencia: CHAVE,
      cliente: { nome: 'Ana Souza', whatsapp: '11987654321' },
      itens: [{ produtoId: produtoRefrigerante.id, quantidade: 2, observacao: null, opcoes: [], precoUnitarioEsperado: 600 }],
      entrega: { tipo: 'retirada' },
      pagamento: { forma: 'dinheiro', trocoPara: 5000 },
      cupom: null,
    });
  });

  it('TROCO_INSUFICIENTE aparece no campo de troco', async () => {
    simularRespostasApi([422, respostaErro('TROCO_INSUFICIENTE', 'O troco precisa ser de pelo menos R$ 12,00.')]);
    const usuario = abrirCheckout();
    await ateOPagamento(usuario, /Dinheiro/u);

    await usuario.type(screen.getByLabelText('Troco para (opcional)'), '10');
    await usuario.click(botaoFinalizar());

    expect(screen.getByLabelText('Troco para (opcional)')).toHaveAccessibleDescription(/O troco precisa ser de pelo menos R\$ 12,00\./u);
    expect(botaoFinalizar()).toBeEnabled();
  });

  it('antes dos dados e da entrega, Finalizar fica desabilitado com o motivo (RF04)', () => {
    abrirCheckout();

    expect(botaoFinalizar()).toBeDisabled();
    expect(botaoFinalizar()).toHaveAccessibleDescription('Preencha seus dados e a entrega para finalizar.');
  });

  it('com a loja fechada, Finalizar fica desabilitado e o horário de abertura aparece (RF20)', async () => {
    const usuario = abrirCheckout('lanche-do-ze', cardapioFechadoSemLogo.loja);
    await ateOPagamento(usuario);

    expect(botaoFinalizar()).toBeDisabled();
    expect(botaoFinalizar()).toHaveAccessibleDescription(/A loja está fechada agora\. Abre .+ às 18:00\./u);
  });

  it('com a loja sem endereço, Finalizar fica desabilitado com o aviso, sem horário (E2-9)', async () => {
    const usuario = abrirCheckout('lanche-do-ze', { recebendoPedidos: false, motivoIndisponibilidade: 'sem_endereco', proximaAberturaEm: null });
    await ateOPagamento(usuario);

    expect(botaoFinalizar()).toBeDisabled();
    expect(botaoFinalizar()).toHaveAccessibleDescription(/^A loja ainda não está recebendo pedidos\./u);
    expect(screen.queryByText(/Abre/u)).toBeNull();
  });

  it('com a loja bloqueada, Finalizar fica desabilitado com o aviso, sem horário (RF33)', async () => {
    const usuario = abrirCheckout('lanche-do-ze', { recebendoPedidos: false, motivoIndisponibilidade: 'bloqueada', proximaAberturaEm: null });
    await ateOPagamento(usuario);

    expect(botaoFinalizar()).toBeDisabled();
    expect(botaoFinalizar()).toHaveAccessibleDescription('Esta loja não está recebendo pedidos no momento.');
  });

  it('no Delivery, abaixo do mínimo, desabilita e mostra quanto falta; na Retirada o mesmo subtotal finaliza (RF25, E2-5)', async () => {
    const fetchSimulado = simularRespostasApi([200, consultaCentroAtendido], [201, pedidoCriado]);
    const usuario = abrirCheckout();
    await ateOPagamentoNoDelivery(usuario);

    expect(botaoFinalizar()).toBeDisabled();
    expect(botaoFinalizar()).toHaveAccessibleDescription(/Faltam R\$\s8,00 para o pedido mínimo de R\$\s20,00\./u);

    await usuario.click(screen.getByRole('button', { name: 'Alterar a entrega' }));
    await usuario.click(screen.getByRole('radio', { name: /Retirada no local/u }));
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    await usuario.click(botaoFinalizar());

    expect(corpoEnviado(fetchSimulado, 1)).toMatchObject({ entrega: { tipo: 'retirada' } });
  });

  it('o toque duplo envia uma única requisição, e o botão mostra que está enviando (RNF10)', async () => {
    const fetchSimulado = vi.fn(() => new Promise<Response>(() => {}));
    vi.stubGlobal('fetch', fetchSimulado);
    const usuario = abrirCheckout();
    await ateOPagamento(usuario);

    await usuario.dblClick(botaoFinalizar());

    expect(fetchSimulado).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Enviando o pedido…' })).toBeDisabled();
  });

  it.each([
    ['falha de rede', FALHA_DE_REDE, /Confira sua conexão/u],
    ['limite de requisições', [429, respostaErro('LIMITE_REQUISICOES', 'Muitas tentativas. Aguarde um instante.')], /Muitas tentativas/u],
    ['erro do servidor', [500, respostaErro('ERRO_INTERNO', 'Erro inesperado.')], /Erro inesperado/u],
  ] as const)('com %s, mantém tudo e tentar de novo reenvia a mesma chave (RNF10)', async (_caso, falha, mensagem) => {
    const fetchSimulado = simularRespostasApi(falha as RespostaSimulada, [201, pedidoCriado]);
    const usuario = abrirCheckout();
    await ateOPagamento(usuario);
    await usuario.click(botaoFinalizar());

    expect(screen.getByRole('alert')).toHaveTextContent(mensagem);
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(corpoEnviado(fetchSimulado, 1)).toEqual(corpoEnviado(fetchSimulado, 0));
    expect(corpoEnviado(fetchSimulado, 1)).toMatchObject({ chaveIdempotencia: CHAVE });
    expect(roteadorSimulado.replace).toHaveBeenCalledWith(`/lanche-do-ze/pedidos/${TOKEN_ACOMPANHAMENTO}`);
  });

  it('o sucesso esvazia o carrinho, com chave nova, e vai para o acompanhamento (RF17, RNF10)', async () => {
    simularRespostasApi([201, pedidoCriado]);
    const usuario = abrirCheckout();
    await ateOPagamento(usuario);

    await usuario.click(botaoFinalizar());

    expect(roteadorSimulado.replace).toHaveBeenCalledWith(`/lanche-do-ze/pedidos/${TOKEN_ACOMPANHAMENTO}`);
    expect(screen.getByRole('status')).toHaveTextContent('Pedido enviado. Abrindo o acompanhamento…');
    const carrinho = carrinhoGuardado();
    expect(carrinho.itens).toEqual([]);
    expect(carrinho.chaveIdempotencia).not.toBe(CHAVE);
    expect(carrinho.chaveIdempotencia).toMatch(/^[0-9a-f-]{36}$/u);
  });

  it('o sucesso na Retirada lembra nome e WhatsApp nesta loja, sem mexer nos endereços (RF04, E2-7)', async () => {
    guardarCliente('lanche-do-ze', [enderecoLembrado]);
    simularRespostasApi([201, pedidoCriado]);
    const usuario = abrirCheckout();
    await usuario.clear(screen.getByLabelText('Nome'));
    await usuario.type(screen.getByLabelText('Nome'), 'Ana S.');
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    await usuario.click(screen.getByRole('radio', { name: /Retirada no local/u }));
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    await usuario.click(screen.getByRole('radio', { name: /Cartão na entrega/u }));

    await usuario.click(botaoFinalizar());

    expect(JSON.parse(String(localStorage.getItem('projetolanche:cliente:lanche-do-ze')))).toEqual({
      versao: 1,
      nome: 'Ana S.',
      whatsapp: '11987654321',
      enderecos: [enderecoLembrado],
    });
  });

  it('o sucesso no Delivery lembra o endereço enviado no início da lista (RF16, E2-1 revista)', async () => {
    guardarCliente('lanche-do-ze', [enderecoLembrado]);
    simularRespostasApi([200, consultaCentroAtendido], [201, { ...pedidoCriado, tipo: 'delivery' }]);
    const usuario = abrirCheckout('lanche-do-ze', { pedidoMinimo: 0 });
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    await escolherDelivery(usuario);
    await usuario.click(screen.getByRole('radio', { name: 'Outro endereço' }));
    await digitarCep(usuario);
    await usuario.type(screen.getByLabelText('Número'), '10');
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    await usuario.click(screen.getByRole('radio', { name: /Cartão na entrega/u }));

    await usuario.click(botaoFinalizar());

    const enviado = { cep: '01001000', logradouro: 'Praça da Sé', numero: '10', complemento: null, pontoReferencia: null, bairro: 'Centro', cidade: 'São Paulo', uf: 'SP' };
    expect(JSON.parse(String(localStorage.getItem('projetolanche:cliente:lanche-do-ze')))).toMatchObject({
      enderecos: [enviado, enderecoLembrado],
    });
  });

  it('CARRINHO_DESATUALIZADO relê o servidor e mostra cada detalhe na linha do índice enviado; removida a linha, reenvia com a mesma chave', async () => {
    guardarDuasLinhas();
    const fetchSimulado = simularRespostasApi(
      [409, { ...respostaErro('CARRINHO_DESATUALIZADO', 'Alguns itens mudaram. Confira o carrinho.'), detalhes: [{ campo: 'itens.1', mensagem: 'Refrigerante lata esgotou.' }] }],
      [201, pedidoCriado],
    );
    const usuario = abrirCheckout();
    await ateOPagamento(usuario);
    await usuario.click(botaoFinalizar());

    expect(roteadorSimulado.refresh).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert')).toHaveTextContent('Alguns itens mudaram. Confira o carrinho.');
    const [linhaLanche, linhaRefri] = within(screen.getByRole('region', { name: 'Resumo do pedido' })).getAllByRole('listitem');
    expect(within(linhaRefri).getByText('Refrigerante lata esgotou.')).toBeVisible();
    expect(within(linhaLanche).queryByText(/esgotou/u)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull();

    await usuario.click(within(linhaRefri).getByRole('button', { name: 'Remover 1× Refrigerante lata' }));
    expect(screen.queryByText('Refrigerante lata esgotou.')).toBeNull();
    await usuario.click(botaoFinalizar());

    expect(corpoEnviado(fetchSimulado, 1)).toMatchObject({ chaveIdempotencia: CHAVE, itens: [{ produtoId: produtoXBurguer.id }] });
  });

  it('LOJA_INDISPONIVEL relê o servidor e mostra a mensagem; com a loja nova, o botão fica desabilitado', async () => {
    simularRespostasApi([409, respostaErro('LOJA_INDISPONIVEL', 'A loja pausou o recebimento de pedidos.')]);
    const usuario = userEvent.setup();
    const tela = renderizarNaLoja(<TelaCheckout loja={cardapioLancheDoZe.loja} />);
    await ateOPagamento(usuario);
    await usuario.click(botaoFinalizar());

    expect(roteadorSimulado.refresh).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert')).toHaveTextContent('A loja pausou o recebimento de pedidos.');

    tela.rerender(<TelaCheckout loja={{ ...cardapioLancheDoZe.loja, recebendoPedidos: false, motivoIndisponibilidade: 'pausada' }} />);
    expect(botaoFinalizar()).toBeDisabled();
  });

  it('BAIRRO_NAO_ATENDIDO reabre a entrega com a mensagem e a oferta de Retirada (RF20)', async () => {
    simularRespostasApi([200, consultaCentroAtendido], [422, respostaErro('BAIRRO_NAO_ATENDIDO', 'A loja não entrega no bairro Centro. Você pode retirar na loja.')]);
    const usuario = abrirCheckout('lanche-do-ze', { pedidoMinimo: 0 });
    await ateOPagamentoNoDelivery(usuario);
    await usuario.click(botaoFinalizar());

    expect(screen.getByRole('alert')).toHaveTextContent('A loja não entrega no bairro Centro.');
    expect(screen.getByLabelText('CEP')).toBeVisible();
    expect(roteadorSimulado.refresh).not.toHaveBeenCalled();

    await usuario.click(screen.getByRole('button', { name: 'Retirar na loja' }));
    expect(screen.getByRole('radio', { name: /Retirada no local/u })).toBeChecked();
    expect(screen.queryByText(/não entrega no bairro/u)).toBeNull();
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByText('Você retira o pedido na loja.')).toBeVisible();
  });

  it('todo Delivery leva a taxa esperada igual à do resumo e nenhum ponto de entrega no modo bairro (S6-13)', async () => {
    const fetchSimulado = simularRespostasApi([200, consultaCentroAtendido], [201, pedidoCriado]);
    const usuario = abrirCheckout('lanche-do-ze', { pedidoMinimo: 0 });
    await ateOPagamentoNoDelivery(usuario);
    expect(screen.getByRole('status', { name: 'Taxa de entrega' })).toHaveTextContent('R$ 5,00');

    await usuario.click(botaoFinalizar());

    const { entrega } = corpoEnviado(fetchSimulado, 1) as { entrega: Record<string, unknown> };
    expect(entrega.taxaEsperada).toBe(500);
    expect(entrega).not.toHaveProperty('pontoEntrega');
  });

  it('TAXA_ENTREGA_ALTERADA refaz a consulta, mostra a taxa nova e o aviso junto do total, e o envio seguinte leva a taxa nova com a mesma chave (p23)', async () => {
    const mensagem = 'A taxa de entrega mudou de R$ 5,00 para R$ 8,00. Confira o total e finalize de novo.';
    const fetchSimulado = simularRespostasApi(
      [200, consultaCentroAtendido],
      [409, respostaErro('TAXA_ENTREGA_ALTERADA', mensagem)],
      [200, { ...consultaCentroAtendido, zona: { ...zonaCentro, taxa: 800 } }],
      [201, pedidoCriado],
    );
    const usuario = abrirCheckout('lanche-do-ze', { pedidoMinimo: 0 });
    await ateOPagamentoNoDelivery(usuario);
    await usuario.click(botaoFinalizar());

    expect(chamadaFeita(fetchSimulado, 2).url).toBe(`${URL_API_TESTE}/api/publico/lojas/lanche-do-ze/entrega/cep/01001000`);
    expect(screen.getByRole('status', { name: 'Taxa de entrega' })).toHaveTextContent('R$ 8,00');
    expect(total()).toHaveTextContent('R$ 20,00');
    expect(within(screen.getByRole('region', { name: 'Resumo do pedido' })).getByRole('alert')).toHaveTextContent(mensagem);
    expect(roteadorSimulado.refresh).not.toHaveBeenCalled();
    expect(botaoFinalizar()).toBeEnabled();

    await usuario.click(botaoFinalizar());

    expect(corpoEnviado(fetchSimulado, 3)).toMatchObject({ chaveIdempotencia: CHAVE, entrega: { taxaEsperada: 800 } });
    expect(screen.queryByText(mensagem)).toBeNull();
  });

  it('TAXA_ENTREGA_ALTERADA com o bairro da lista mantém o bairro escolhido e usa a taxa nova dele', async () => {
    const mensagem = 'A taxa de entrega mudou.';
    const fetchSimulado = simularRespostasApi(
      [200, consultaEscolherBairro],
      [200, { bairros: [zonaCentro, zonaMooca] }],
      [409, respostaErro('TAXA_ENTREGA_ALTERADA', mensagem)],
      [200, consultaEscolherBairro],
      [200, { bairros: [zonaCentro, { ...zonaMooca, taxa: 300 }] }],
      [201, pedidoCriado],
    );
    const usuario = abrirCheckout('lanche-do-ze', { pedidoMinimo: 0 });
    await identificar(usuario);
    await escolherDelivery(usuario);
    await digitarCep(usuario);
    await usuario.selectOptions(screen.getByLabelText('Bairro'), zonaMooca.id);
    await usuario.type(screen.getByLabelText('Rua'), 'Rua A');
    await usuario.type(screen.getByLabelText('Número'), '1');
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    await usuario.click(screen.getByRole('radio', { name: /Cartão na entrega/u }));
    await usuario.click(botaoFinalizar());

    expect(screen.getByRole('status', { name: 'Taxa de entrega' })).toHaveTextContent('R$ 3,00');
    await usuario.click(botaoFinalizar());

    expect(corpoEnviado(fetchSimulado, 5)).toMatchObject({ entrega: { taxaEsperada: 300, endereco: { bairro: 'Mooca' } } });
  });

  it('ENDERECO_FORA_DO_RAIO bloqueia o Delivery como bairro não atendido e oferece a Retirada (RF20)', async () => {
    simularRespostasApi([200, consultaCentroAtendido], [422, respostaErro('ENDERECO_FORA_DO_RAIO', 'Este endereço está fora da área de entrega. Você pode retirar na loja.')]);
    const usuario = abrirCheckout('lanche-do-ze', { pedidoMinimo: 0 });
    await ateOPagamentoNoDelivery(usuario);
    await usuario.click(botaoFinalizar());

    expect(screen.getByRole('alert')).toHaveTextContent('fora da área de entrega');
    await usuario.click(screen.getByRole('button', { name: 'Retirar na loja' }));
    expect(screen.getByRole('radio', { name: /Retirada no local/u })).toBeChecked();
    expect(screen.queryByRole('radio', { name: /Delivery/u })).not.toBeNull();
  });

  describe('troca do modo de entrega com a tela aberta (S6-14)', () => {
    const AVISO = 'A forma de calcular a entrega desta loja mudou. Confira o endereço e a taxa.';

    it('na criação do pedido, relê a loja e volta ao passo da entrega; com a loja no modo raio o Delivery calcula a taxa de novo, e o texto digitado fica', async () => {
      const fetchSimulado = simularRespostasApi(
        [200, consultaCentroAtendido],
        [409, respostaErro('MODO_ENTREGA_DIFERENTE', 'O modo mudou.')],
        [201, pedidoCriado],
      );
      const usuario = userEvent.setup();
      const tela = renderizarNaLoja(<TelaCheckout loja={{ ...cardapioLancheDoZe.loja, pedidoMinimo: 0 }} />);
      await ateOPagamentoNoDelivery(usuario);
      await usuario.click(botaoFinalizar());

      expect(roteadorSimulado.refresh).toHaveBeenCalledTimes(1);
      expect(screen.getByText(AVISO)).toBeVisible();

      tela.rerender(<TelaCheckout loja={{ ...cardapioLancheDoZe.loja, pedidoMinimo: 0, modoEntrega: 'raio' }} />);

      expect(screen.getByText(AVISO)).toBeVisible();
      expect(screen.getByRole('radio', { name: /Delivery/u })).not.toBeChecked();
      expect(screen.queryByLabelText('CEP')).toBeNull();
      expect(screen.getByRole('radio', { name: /Retirada no local/u })).not.toBeChecked();
      expect(screen.queryByRole('status', { name: 'Taxa de entrega' })).toBeNull();
      await usuario.click(screen.getByRole('radio', { name: /Delivery/u }));
      expect(screen.getByLabelText('Número')).toHaveValue('10');
      expect(screen.getByLabelText('Bairro')).toHaveValue('Centro');
      expect(screen.getByLabelText('Cidade')).toHaveValue('São Paulo');
      expect(screen.getByText('Calculando a taxa de entrega…')).toBeVisible();
      expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();

      await usuario.click(screen.getByRole('radio', { name: /Retirada no local/u }));
      await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
      expect(screen.queryByText(AVISO)).toBeNull();
      await usuario.click(screen.getByRole('radio', { name: /Cartão na entrega/u }));
      await usuario.click(botaoFinalizar());

      expect(corpoEnviado(fetchSimulado, 2)).toMatchObject({ chaveIdempotencia: CHAVE, entrega: { tipo: 'retirada' } });
    });

    it('na consulta do CEP, relê a loja e mostra o mesmo aviso', async () => {
      simularRespostasApi([409, respostaErro('MODO_ENTREGA_DIFERENTE', 'O modo mudou.')]);
      const usuario = abrirCheckout();
      await identificar(usuario);
      await escolherDelivery(usuario);
      await digitarCep(usuario);

      expect(roteadorSimulado.refresh).toHaveBeenCalledTimes(1);
      expect(screen.getByText(AVISO)).toBeVisible();
    });
  });

  it('PEDIDO_MINIMO_NAO_ATINGIDO mostra a mensagem junto do resumo, sem tentar de novo', async () => {
    simularRespostasApi([200, consultaCentroAtendido], [422, respostaErro('PEDIDO_MINIMO_NAO_ATINGIDO', 'Faltam R$ 7,50 para o pedido mínimo de R$ 30,00.')]);
    const usuario = abrirCheckout('lanche-do-ze', { pedidoMinimo: 0 });
    await ateOPagamentoNoDelivery(usuario);
    await usuario.click(botaoFinalizar());

    expect(screen.getByRole('alert')).toHaveTextContent('Faltam R$ 7,50 para o pedido mínimo de R$ 30,00.');
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull();
    expect(roteadorSimulado.replace).not.toHaveBeenCalled();
  });

  describe('CPF do PIX pelo PagBank (RF04, R5-5, S5-10)', () => {
    const cpf = gerarCpfValido();
    const cpfMascarado = `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`;
    const lojaPagBank = { pixDisponivel: true, pixExigeCpf: true } as const;
    const campoCpf = () => screen.getByRole('textbox', { name: 'CPF' });

    it('o campo só aparece com PIX escolhido e a loja exigindo o CPF', async () => {
      const usuario = abrirCheckout('lanche-do-ze', lojaPagBank);
      await ateOPagamento(usuario, /Dinheiro/u);
      expect(screen.queryByLabelText('CPF')).toBeNull();
      await usuario.click(screen.getByRole('radio', { name: /Cartão na entrega/u }));
      expect(screen.queryByLabelText('CPF')).toBeNull();

      await usuario.click(screen.getByRole('radio', { name: /PIX Online/u }));

      expect(campoCpf()).toHaveAttribute('inputmode', 'numeric');
      expect(campoCpf()).toHaveAttribute('autocomplete', 'off');
      expect(screen.getByText('O serviço de pagamento desta loja pede o CPF de quem paga o PIX. Ele não fica guardado.')).toBeVisible();
    });

    it('sem a exigência (Mercado Pago), nenhum campo e o PIX vai só com a forma', async () => {
      const fetchSimulado = simularRespostasApi([201, { ...pedidoCriado, status: 'aguardando_pagamento' }]);
      const usuario = abrirCheckout('lanche-do-ze', { pixDisponivel: true, pixExigeCpf: false });
      await ateOPagamento(usuario, /PIX Online/u);
      expect(screen.queryByLabelText('CPF')).toBeNull();

      await usuario.click(botaoFinalizar());

      expect(corpoEnviado(fetchSimulado, 0).pagamento).toEqual({ forma: 'pix' });
    });

    it('a máscara aparece ao digitar, ao colar com pontuação e ao apagar', async () => {
      const usuario = abrirCheckout('lanche-do-ze', lojaPagBank);
      await ateOPagamento(usuario, /PIX Online/u);

      await usuario.type(campoCpf(), '1234567890');
      expect(campoCpf()).toHaveValue('123.456.789-0');
      await usuario.clear(campoCpf());
      await usuario.click(campoCpf());
      await usuario.paste(cpfMascarado);
      expect(campoCpf()).toHaveValue(cpfMascarado);
      await usuario.type(campoCpf(), '{Backspace}{Backspace}');
      expect(campoCpf()).toHaveValue(cpfMascarado.slice(0, 11));
    });

    it('CPF vazio ou inválido não envia: mensagem no campo, com o foco nele', async () => {
      const fetchSimulado = simularRespostasApi([201, pedidoCriado]);
      const usuario = abrirCheckout('lanche-do-ze', lojaPagBank);
      await ateOPagamento(usuario, /PIX Online/u);

      await usuario.click(botaoFinalizar());
      expect(screen.getByText('Informe os 11 números do CPF.')).toBeVisible();
      expect(campoCpf()).toHaveFocus();
      expect(campoCpf()).toBeInvalid();

      await usuario.type(campoCpf(), '12345678900');
      await usuario.click(botaoFinalizar());
      expect(campoCpf()).toHaveFocus();
      expect(fetchSimulado).not.toHaveBeenCalled();
    });

    it('CPF válido envia só os 11 dígitos e nada do aparelho guarda o CPF', async () => {
      const fetchSimulado = simularRespostasApi([201, { ...pedidoCriado, status: 'aguardando_pagamento' }]);
      const usuario = abrirCheckout('lanche-do-ze', lojaPagBank);
      await ateOPagamento(usuario, /PIX Online/u);
      await usuario.type(campoCpf(), cpf);
      expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(cpf);

      await usuario.click(botaoFinalizar());

      expect(corpoEnviado(fetchSimulado, 0).pagamento).toEqual({ forma: 'pix', cpf });
      expect(roteadorSimulado.replace).toHaveBeenCalled();
      expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(cpf);
      expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(cpfMascarado);
      expect(document.cookie).not.toContain(cpf);
    });

    it('CPF_PAGADOR_OBRIGATORIO põe a mensagem no campo e relê a loja; com a loja nova o campo aparece', async () => {
      const fetchSimulado = simularRespostasApi([422, respostaErro('CPF_PAGADOR_OBRIGATORIO', 'Informe o CPF para pagar com PIX.')]);
      const usuario = abrirCheckout('lanche-do-ze', { pixDisponivel: true, pixExigeCpf: false });
      await ateOPagamento(usuario, /PIX Online/u);

      await usuario.click(botaoFinalizar());

      expect(roteadorSimulado.refresh).toHaveBeenCalled();
      expect(fetchSimulado).toHaveBeenCalledTimes(1);
      expect(screen.queryByText('Informe o CPF para pagar com PIX.')).toBeNull();
    });

    it('CPF_PAGADOR_OBRIGATORIO com o campo à vista mostra a mensagem do servidor nele', async () => {
      simularRespostasApi([422, respostaErro('CPF_PAGADOR_OBRIGATORIO', 'Informe o CPF para pagar com PIX.')]);
      const usuario = abrirCheckout('lanche-do-ze', lojaPagBank);
      await ateOPagamento(usuario, /PIX Online/u);
      await usuario.type(campoCpf(), cpf);

      await usuario.click(botaoFinalizar());

      expect(screen.getByText('Informe o CPF para pagar com PIX.')).toBeVisible();
      expect(campoCpf()).toHaveFocus();
      expect(campoCpf()).toHaveValue(cpfMascarado);
    });

    it('depois de PROVEDOR_PIX_INDISPONIVEL, "Tentar de novo" reenvia o mesmo CPF com a mesma chave (RNF10)', async () => {
      const fetchSimulado = simularRespostasApi(
        [503, respostaErro('PROVEDOR_PIX_INDISPONIVEL', 'Não foi possível gerar o PIX agora.')],
        [201, pedidoCriado],
      );
      const usuario = abrirCheckout('lanche-do-ze', lojaPagBank);
      await ateOPagamento(usuario, /PIX Online/u);
      await usuario.type(campoCpf(), cpf);
      await usuario.click(botaoFinalizar());

      await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }));

      expect(corpoEnviado(fetchSimulado, 1).chaveIdempotencia).toBe(CHAVE);
      expect(corpoEnviado(fetchSimulado, 1).pagamento).toEqual({ forma: 'pix', cpf });
    });
  });

  describe('cupom de desconto (RF18, seções 5.2, 5.5 e 5.6)', () => {
    const cupomValido = [200, { codigo: 'BEMVINDO', desconto: 500 }] as const;
    const resumo = () => screen.getByRole('region', { name: 'Resumo do pedido' });

    async function aplicarCupom(usuario: Usuario, codigo = 'bemvindo') {
      await usuario.type(screen.getByLabelText('Cupom de desconto'), codigo);
      await usuario.click(screen.getByRole('button', { name: 'Aplicar' }));
    }

    it('aplicar mostra o desconto e o total estimado reduzido; a validação leva o subtotal e, sem WhatsApp, null', async () => {
      const fetchSimulado = simularRespostasApi(cupomValido);
      const usuario = abrirCheckout();

      await aplicarCupom(usuario);

      expect(chamadaFeita(fetchSimulado).url).toBe(`${URL_API_TESTE}/api/publico/lojas/lanche-do-ze/cupons/validacao`);
      expect(corpoEnviado(fetchSimulado, 0)).toEqual({ codigo: 'bemvindo', subtotal: 1200, whatsapp: null });
      expect(await within(resumo()).findByText('Cupom BEMVINDO aplicado')).toBeVisible();
      expect(within(resumo()).getByRole('status', { name: 'Desconto' })).toHaveTextContent('−R$ 5,00');
      expect(total()).toHaveTextContent('R$ 7,00');
      expect(screen.getByLabelText('Cupom de desconto')).toHaveValue('');
      expect(JSON.stringify({ ...localStorage })).not.toContain('BEMVINDO');
    });

    it('no Delivery o total é subtotal − desconto + taxa, e a validação leva o WhatsApp já informado', async () => {
      const fetchSimulado = simularRespostasApi([200, consultaCentroAtendido], cupomValido);
      const usuario = abrirCheckout();
      await ateOPagamentoNoDelivery(usuario);

      await aplicarCupom(usuario);

      expect(await within(resumo()).findByText('Cupom BEMVINDO aplicado')).toBeVisible();
      expect(corpoEnviado(fetchSimulado, 1)).toEqual({ codigo: 'bemvindo', subtotal: 1200, whatsapp: '11987654321' });
      expect(total()).toHaveTextContent('R$ 12,00');
    });

    it('cupom que não vale mostra o motivo no campo, sem desconto', async () => {
      simularRespostasApi([422, { ...respostaErro('CUPOM_INVALIDO', 'Este cupom esgotou.'), detalhes: [{ campo: 'codigo', mensagem: 'Este cupom esgotou.' }] }]);
      const usuario = abrirCheckout();

      await aplicarCupom(usuario);

      expect(await screen.findByLabelText('Cupom de desconto')).toHaveAccessibleDescription('Este cupom esgotou.');
      expect(screen.getByLabelText('Cupom de desconto')).toHaveValue('bemvindo');
      expect(screen.queryByRole('status', { name: 'Desconto' })).toBeNull();
      expect(total()).toHaveTextContent('R$ 12,00');
    });

    it('código fora do formato é barrado pelo esquema, sem chamar a API', async () => {
      const fetchSimulado = simularRespostasApi();
      const usuario = abrirCheckout();

      await aplicarCupom(usuario, 'a b');

      expect(screen.getByLabelText('Cupom de desconto')).toHaveAccessibleDescription(/Código inválido/u);
      expect(fetchSimulado).not.toHaveBeenCalled();
    });

    it('o limite de requisições mostra a mensagem e mantém o que foi digitado', async () => {
      simularRespostasApi([429, respostaErro('LIMITE_REQUISICOES', 'Muitas tentativas. Aguarde um instante.')]);
      const usuario = abrirCheckout();

      await aplicarCupom(usuario);

      expect(await screen.findByLabelText('Cupom de desconto')).toHaveAccessibleDescription('Muitas tentativas. Aguarde um instante.');
      expect(screen.getByLabelText('Cupom de desconto')).toHaveValue('bemvindo');
    });

    it('mostra que está validando e não deixa aplicar duas vezes', async () => {
      const fetchSimulado = vi.fn(() => new Promise<Response>(() => {}));
      vi.stubGlobal('fetch', fetchSimulado);
      const usuario = abrirCheckout();

      await aplicarCupom(usuario);

      expect(screen.getByRole('button', { name: 'Validando…' })).toBeDisabled();
      expect(fetchSimulado).toHaveBeenCalledTimes(1);
    });

    it('aplicar outro cupom troca o anterior; Remover tira o desconto', async () => {
      simularRespostasApi(cupomValido, [200, { codigo: 'FRETE2', desconto: 250 }]);
      const usuario = abrirCheckout();
      await aplicarCupom(usuario);
      await within(resumo()).findByText('Cupom BEMVINDO aplicado');

      await aplicarCupom(usuario, 'frete2');

      expect(await within(resumo()).findByText('Cupom FRETE2 aplicado')).toBeVisible();
      expect(within(resumo()).queryByText('Cupom BEMVINDO aplicado')).toBeNull();
      expect(total()).toHaveTextContent('R$ 9,50');

      await usuario.click(screen.getByRole('button', { name: 'Remover o cupom FRETE2' }));

      expect(screen.queryByRole('status', { name: 'Desconto' })).toBeNull();
      expect(total()).toHaveTextContent('R$ 12,00');
    });

    it('um cupom recusado ao trocar tira o anterior: o desconto mostrado nunca é de um cupom recusado', async () => {
      simularRespostasApi(cupomValido, [422, respostaErro('CUPOM_INVALIDO', 'Cupom não encontrado.')]);
      const usuario = abrirCheckout();
      await aplicarCupom(usuario);
      await within(resumo()).findByText('Cupom BEMVINDO aplicado');

      await aplicarCupom(usuario, 'outro');

      expect(await screen.findByLabelText('Cupom de desconto')).toHaveAccessibleDescription('Cupom não encontrado.');
      expect(screen.queryByRole('status', { name: 'Desconto' })).toBeNull();
    });

    it('código fora do formato ou falha de conexão não tiram o cupom já aplicado: só um veredito do servidor tira', async () => {
      simularRespostasApi(cupomValido, FALHA_DE_REDE, [429, respostaErro('LIMITE_REQUISICOES', 'Muitas tentativas. Aguarde um instante.')]);
      const usuario = abrirCheckout();
      await aplicarCupom(usuario);
      await within(resumo()).findByText('Cupom BEMVINDO aplicado');

      await aplicarCupom(usuario, 'a b');
      expect(screen.getByLabelText('Cupom de desconto')).toHaveAccessibleDescription(/Código inválido/u);
      expect(within(resumo()).getByText('Cupom BEMVINDO aplicado')).toBeVisible();

      await usuario.clear(screen.getByLabelText('Cupom de desconto'));
      await aplicarCupom(usuario, 'frete2');

      expect(await screen.findByLabelText('Cupom de desconto')).toHaveAccessibleDescription(/Confira sua conexão/u);
      expect(within(resumo()).getByText('Cupom BEMVINDO aplicado')).toBeVisible();
      expect(total()).toHaveTextContent('R$ 7,00');

      await usuario.click(screen.getByRole('button', { name: 'Aplicar' }));

      expect(await screen.findByLabelText('Cupom de desconto')).toHaveAccessibleDescription('Muitas tentativas. Aguarde um instante.');
      expect(within(resumo()).getByText('Cupom BEMVINDO aplicado')).toBeVisible();
    });

    it('envia o cupom e o desconto que o cliente viu no pedido', async () => {
      const fetchSimulado = simularRespostasApi(cupomValido, [201, pedidoCriado]);
      const usuario = abrirCheckout();
      await ateOPagamento(usuario);
      await aplicarCupom(usuario);
      await within(resumo()).findByText('Cupom BEMVINDO aplicado');

      await usuario.click(botaoFinalizar());

      expect(corpoEnviado(fetchSimulado, 1)).toMatchObject({ chaveIdempotencia: CHAVE, cupom: { codigo: 'BEMVINDO', descontoEsperado: 500 } });
    });

    it('CUPOM_INVALIDO na criação tira o cupom, mostra a mensagem no campo, mantém o resto e reenvia com a mesma chave', async () => {
      const mensagem = 'O desconto do cupom BEMVINDO mudou de R$ 5,00 para R$ 4,00.';
      const fetchSimulado = simularRespostasApi(cupomValido, [422, respostaErro('CUPOM_INVALIDO', mensagem)], [201, pedidoCriado]);
      const usuario = abrirCheckout();
      await ateOPagamento(usuario);
      await aplicarCupom(usuario);
      await within(resumo()).findByText('Cupom BEMVINDO aplicado');
      await usuario.click(botaoFinalizar());

      expect(await screen.findByLabelText('Cupom de desconto')).toHaveAccessibleDescription(mensagem);
      expect(screen.queryByRole('status', { name: 'Desconto' })).toBeNull();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.getByText('Ana Souza')).toBeVisible();
      expect(screen.getByRole('radio', { name: /Cartão na entrega/u })).toBeChecked();

      await usuario.click(botaoFinalizar());

      expect(corpoEnviado(fetchSimulado, 2)).toMatchObject({ chaveIdempotencia: CHAVE, cupom: null });
      expect(roteadorSimulado.replace).toHaveBeenCalledWith(`/lanche-do-ze/pedidos/${TOKEN_ACOMPANHAMENTO}`);
    });

    it('o pedido mínimo do Delivery olha o subtotal antes do desconto (RF25)', async () => {
      simularRespostasApi([200, consultaCentroAtendido], cupomValido);
      const usuario = abrirCheckout('lanche-do-ze', { pedidoMinimo: 1000 });
      await ateOPagamentoNoDelivery(usuario);

      await aplicarCupom(usuario);
      await within(resumo()).findByText('Cupom BEMVINDO aplicado');

      expect(total()).toHaveTextContent('R$ 12,00');
      expect(botaoFinalizar()).toBeEnabled();
    });

    describe('subtotal que muda com o cupom aplicado', () => {
      /** Carrinho de duas linhas; aplica o cupom, recebe CARRINHO_DESATUALIZADO e tira a linha do refrigerante. */
      async function ateMudarOSubtotal(valida: Response) {
        guardarDuasLinhas();
        let responder: (resposta: Response) => void = () => {};
        const fetchSimulado = vi
          .fn<(url: URL, opcoes: RequestInit) => Promise<Response>>()
          .mockResolvedValueOnce(new Response(JSON.stringify({ codigo: 'BEMVINDO', desconto: 500 }), { status: 200 }))
          .mockResolvedValueOnce(
            new Response(
              JSON.stringify({ ...respostaErro('CARRINHO_DESATUALIZADO', 'Alguns itens mudaram.'), detalhes: [{ campo: 'itens.1', mensagem: 'Refrigerante lata esgotou.' }] }),
              { status: 409 },
            ),
          )
          .mockImplementationOnce(() => new Promise<Response>((resolver) => { responder = resolver; }));
        vi.stubGlobal('fetch', fetchSimulado);
        const usuario = abrirCheckout();
        await ateOPagamento(usuario);
        await aplicarCupom(usuario);
        await within(resumo()).findByText('Cupom BEMVINDO aplicado');
        await usuario.click(botaoFinalizar());
        await usuario.click(await screen.findByRole('button', { name: 'Remover 1× Refrigerante lata' }));
        return { fetchSimulado, responder: () => responder(valida) };
      }

      it('valida de novo com o subtotal novo e só habilita Finalizar quando o servidor responde', async () => {
        const { fetchSimulado, responder } = await ateMudarOSubtotal(new Response(JSON.stringify({ codigo: 'BEMVINDO', desconto: 400 }), { status: 200 }));

        expect(corpoEnviado(fetchSimulado, 2)).toMatchObject({ codigo: 'BEMVINDO', subtotal: 2490, whatsapp: '11987654321' });
        expect(within(resumo()).getByText('Conferindo o cupom…')).toBeVisible();
        expect(botaoFinalizar()).toBeDisabled();
        expect(screen.getByText('Conferindo o cupom de desconto antes de finalizar.')).toBeVisible();

        responder();

        expect(await within(resumo()).findByText('Cupom BEMVINDO aplicado')).toBeVisible();
        expect(within(resumo()).getByRole('status', { name: 'Desconto' })).toHaveTextContent('−R$ 4,00');
        expect(total()).toHaveTextContent('R$ 20,90');
        expect(botaoFinalizar()).toBeEnabled();
        expect(fetchSimulado).toHaveBeenCalledTimes(3);
      });

      it('a resposta de uma conferência antiga não sobrescreve a da conferência do subtotal atual', async () => {
        guardarDuasLinhas();
        const outroRefri = { ...linhaDoItem(produtoRefrigerante, {}, 'refri2') };
        const guardado = JSON.parse(String(localStorage.getItem('projetolanche:carrinho:lanche-do-ze'))) as { itens: unknown[] };
        localStorage.setItem('projetolanche:carrinho:lanche-do-ze', JSON.stringify({ ...guardado, itens: [...guardado.itens, outroRefri] }));
        const respondedores: ((resposta: Response) => void)[] = [];
        const esperar = () => new Promise<Response>((resolver) => { respondedores.push(resolver); });
        const desatualizado = { ...respostaErro('CARRINHO_DESATUALIZADO', 'Alguns itens mudaram.'), detalhes: [{ campo: 'itens.1', mensagem: 'Esgotou.' }, { campo: 'itens.2', mensagem: 'Esgotou.' }] };
        vi.stubGlobal(
          'fetch',
          vi
            .fn<(url: URL, opcoes: RequestInit) => Promise<Response>>()
            .mockResolvedValueOnce(new Response(JSON.stringify({ codigo: 'BEMVINDO', desconto: 500 }), { status: 200 }))
            .mockResolvedValueOnce(new Response(JSON.stringify(desatualizado), { status: 409 }))
            .mockImplementationOnce(esperar)
            .mockImplementationOnce(esperar),
        );
        const usuario = abrirCheckout();
        await ateOPagamento(usuario);
        await aplicarCupom(usuario);
        await within(resumo()).findByText('Cupom BEMVINDO aplicado');
        await usuario.click(botaoFinalizar());
        const [removerPrimeiro, removerSegundo] = await screen.findAllByRole('button', { name: 'Remover 1× Refrigerante lata' });
        await usuario.click(removerPrimeiro);
        await usuario.click(removerSegundo);
        expect(respondedores).toHaveLength(2);

        respondedores[1](new Response(JSON.stringify({ codigo: 'BEMVINDO', desconto: 400 }), { status: 200 }));
        expect(await within(resumo()).findByText('Cupom BEMVINDO aplicado')).toBeVisible();
        respondedores[0](new Response(JSON.stringify({ codigo: 'BEMVINDO', desconto: 300 }), { status: 200 }));
        await act(async () => {});

        expect(within(resumo()).getByRole('status', { name: 'Desconto' })).toHaveTextContent('−R$ 4,00');
        expect(botaoFinalizar()).toBeEnabled();
      });

      it('se o cupom deixou de valer para o subtotal novo, sai o desconto e fica o motivo no campo', async () => {
        const motivo = 'Este cupom vale para pedidos a partir de R$ 30,00. Faltam R$ 5,10.';
        const { responder } = await ateMudarOSubtotal(new Response(JSON.stringify(respostaErro('CUPOM_INVALIDO', motivo)), { status: 422 }));

        responder();

        expect(await screen.findByLabelText('Cupom de desconto')).toHaveAccessibleDescription(motivo);
        expect(screen.queryByRole('status', { name: 'Desconto' })).toBeNull();
        expect(total()).toHaveTextContent('R$ 24,90');
        expect(botaoFinalizar()).toBeEnabled();
      });
    });
  });
});
