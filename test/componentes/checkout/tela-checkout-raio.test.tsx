import { act, configure, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { linhaDoItem, novoCarrinho } from '@/carrinho/carrinho';
import { ESPERA_PARA_LOCALIZAR_MS } from '@/checkout/espera-para-localizar';
import { TelaCheckout } from '@/componentes/checkout/tela-checkout';
import type { Coordenadas, LojaPublica } from '@/contratos';

import { chamadaFeita, configurarBaseApi, simularRespostasApi } from '../../apoio/api';
import { respostaErro } from '../../apoio/autenticacao';
import { renderizarNaLoja } from '../../apoio/carrinho';
import { cardapioLancheDoZe, produtoRefrigerante } from '../../apoio/cardapio-publico';
import { enderecoDaSe, pontoLojaDeTeste } from '../../apoio/entregas';
import { mapaRenderizado, PONTO_SOLTO_NO_TESTE } from '../../apoio/mapa-falso';
import { roteadorSimulado } from '../../apoio/navegacao';
import { pedidoCriado } from '../../apoio/pedidos';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);

/*
 * Checkout no modo raio (F85; RF05, RF16, RF20; R6-9): o endereço completo é localizado sozinho; achado com precisão,
 * a taxa sai sem mapa; impreciso, o cliente marca o local no mapa.
 */

// O endereço só é localizado depois de o cliente parar de digitar (ESPERA_PARA_LOCALIZAR_MS).
configure({ asyncUtilTimeout: 4000 });

const CHAVE = '3b241101-e2bb-4255-8caf-4136c566a962';
const SLUG = 'lanche-do-ze';
const AVISO_MOVIDO = 'Confira se o pino está no local da entrega.';
const AVISO_APROXIMADO = 'Não achamos o endereço exato no mapa. Toque no local da entrega ou arraste o pino até ele.';

type Usuario = ReturnType<typeof userEvent.setup>;
type FetchSimulado = ReturnType<typeof simularRespostasApi>;

const cepDaSe = { situacao: 'encontrado', endereco: { cep: '01001000', logradouro: 'Praça da Sé', bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' } };
const cepSemBairro = { situacao: 'encontrado', endereco: { cep: '01001000', logradouro: null, bairro: null, cidade: 'São Paulo', uf: 'SP' } };
const achado = { situacao: 'encontrado', coordenadas: pontoLojaDeTeste };
const aproximado = { situacao: 'aproximado', coordenadas: pontoLojaDeTeste };
const atendido = (taxa: number) => ({ situacao: 'atendido', taxa });
const foraDoRaio = { situacao: 'fora_do_raio' };

function guardarCarrinho() {
  const linha = { ...linhaDoItem(produtoRefrigerante, {}, 'refri'), quantidade: 2 };
  localStorage.setItem(`projetolanche:carrinho:${SLUG}`, JSON.stringify({ ...novoCarrinho(CHAVE), itens: [linha] }));
}

function guardarCliente(enderecos: readonly unknown[]) {
  localStorage.setItem(`projetolanche:cliente:${SLUG}`, JSON.stringify({ versao: 1, nome: 'Ana Souza', whatsapp: '11987654321', enderecos }));
}

function registroGuardado() {
  return JSON.parse(String(localStorage.getItem(`projetolanche:cliente:${SLUG}`))) as { enderecos: Record<string, unknown>[] };
}

function abrirCheckout(loja: Partial<LojaPublica> = {}) {
  const usuario = userEvent.setup();
  const tela = renderizarNaLoja(<TelaCheckout loja={{ ...cardapioLancheDoZe.loja, slug: SLUG, pedidoMinimo: 0, modoEntrega: 'raio', ...loja }} />, SLUG);
  return { usuario, tela };
}

const AVISO_CONFERIR = 'Confira o endereço, principalmente a rua e o número: a localização do aparelho é aproximada.';
const SEM_ENDERECO = 'Preencha o endereço completo, com o número, para ver a taxa de entrega.';
const ENTREGAMOS = 'Entregamos neste endereço.';

const botao = (nome: string) => screen.getByRole('button', { name: nome });
const caminhoDaChamada = (fetchSimulado: FetchSimulado, indice: number) => new URL(chamadaFeita(fetchSimulado, indice).url).pathname.replace(`/api/publico/lojas/${SLUG}/entrega/raio`, '');
const corpoDaChamada = (fetchSimulado: FetchSimulado, indice: number) => JSON.parse(String(chamadaFeita(fetchSimulado, indice).opcoes.body)) as Record<string, unknown>;

async function identificar(usuario: Usuario) {
  await usuario.type(screen.getByLabelText('Nome'), 'Ana Souza');
  await usuario.type(screen.getByLabelText('WhatsApp'), '11987654321');
  await usuario.click(botao('Continuar'));
}

async function escolherDelivery(usuario: Usuario) {
  await usuario.click(screen.getByRole('radio', { name: /Delivery/u }));
}

/** CEP da Sé (a consulta traz rua, bairro e cidade) e o número 10. */
async function preencherEndereco(usuario: Usuario) {
  await usuario.type(screen.getByLabelText('CEP'), '01001000');
  await screen.findByDisplayValue('Praça da Sé');
  await usuario.type(screen.getByLabelText('Número'), '10');
}

async function confirmarLocal(usuario: Usuario) {
  await usuario.click(botao('Confirmar local'));
}

async function ateOEndereco(usuario: Usuario) {
  await identificar(usuario);
  await escolherDelivery(usuario);
  await preencherEndereco(usuario);
}

/** Do início até a taxa na tela, com o endereço achado com precisão. */
async function ateATaxa(usuario: Usuario) {
  await ateOEndereco(usuario);
  await screen.findByText(ENTREGAMOS);
}

/** Do início até o mapa aberto, com o endereço impreciso. */
async function ateOMapa(usuario: Usuario) {
  await ateOEndereco(usuario);
  await screen.findByTestId('pino');
}

/** Do início até o local marcado e confirmado no mapa. */
async function ateOLocalConfirmado(usuario: Usuario) {
  await ateOMapa(usuario);
  await usuario.click(botao('Tocar no mapa'));
  await confirmarLocal(usuario);
  await screen.findByText('Local confirmado.');
}

async function ateOPagamento(usuario: Usuario) {
  await ateATaxa(usuario);
  await usuario.click(botao('Continuar'));
  await usuario.click(screen.getByRole('radio', { name: /Cartão na entrega/u }));
}

const taxaDoResumo = () => screen.getByRole('status', { name: 'Taxa de entrega' });

/** Um `fetch` que só responde quando o teste manda (para provar que a resposta atrasada é descartada). */
function simularRespostaAdiada() {
  let liberar: (resposta: Response) => void = () => {};
  const promessa = new Promise<Response>((resolver) => {
    liberar = resolver;
  });
  vi.stubGlobal('fetch', vi.fn(() => promessa));
  return (corpo: unknown) => liberar(new Response(JSON.stringify(corpo), { status: 200 }));
}

function simularGps(resultado: { coords: Coordenadas } | 'negado') {
  const getCurrentPosition = vi.fn((sucesso: (posicao: unknown) => void, erro: (e: unknown) => void) => {
    if (resultado === 'negado') {
      erro({ code: 1 });
    } else {
      sucesso({ coords: resultado.coords });
    }
  });
  Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true });
  return getCurrentPosition;
}

describe('checkout no modo raio: endereço pelo CEP (RF16, p2, S6-7)', () => {
  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho();
  });

  it('o CEP preenche rua, bairro, cidade e UF, e não há lista de bairros', async () => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.type(screen.getByLabelText('CEP'), '01001000');

    await screen.findByDisplayValue('Praça da Sé');
    expect(screen.getByLabelText('Bairro')).toHaveValue('Sé');
    expect(screen.getByLabelText('Cidade')).toHaveValue('São Paulo');
    expect(screen.getByLabelText('UF')).toHaveValue('SP');
    expect(caminhoDaChamada(fetchSimulado, 0)).toBe('/cep/01001000');
    expect(screen.queryByRole('combobox', { name: 'Bairro' })).toBeNull();
  });

  it('CEP sem bairro: preenche o que veio e o cliente digita o resto', async () => {
    simularRespostasApi([200, cepSemBairro]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.type(screen.getByLabelText('CEP'), '01001000');

    await waitFor(() => expect(screen.getByLabelText('Cidade')).toHaveValue('São Paulo'));
    expect(screen.getByLabelText('Bairro')).toHaveValue('');
    await usuario.type(screen.getByLabelText('Bairro'), 'Sé');
    expect(screen.getByLabelText('Bairro')).toHaveValue('Sé');
  });

  it.each([
    ['nao_encontrado', 'Não achamos este CEP. Digite o endereço.'],
    ['indisponivel', 'Não conseguimos consultar o CEP agora. Digite o endereço.'],
  ])('CEP %s: avisa e deixa digitar o endereço', async (situacao, aviso) => {
    simularRespostasApi([200, { situacao }]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.type(screen.getByLabelText('CEP'), '01001000');

    expect(await screen.findByText(aviso)).toBeVisible();
    await usuario.type(screen.getByLabelText('Rua'), 'Rua Qualquer');
    expect(screen.getByLabelText('Rua')).toHaveValue('Rua Qualquer');
  });

  it('falha de conexão na consulta mostra a mensagem e não trava a digitação', async () => {
    simularRespostasApi([503, respostaErro('LIMITE_REQUISICOES', 'Muitas tentativas. Tente de novo em instantes.')]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.type(screen.getByLabelText('CEP'), '01001000');

    expect(await screen.findByText('Muitas tentativas. Tente de novo em instantes.')).toBeVisible();
    expect(screen.getByLabelText('Rua')).toBeEnabled();
  });

  it('apagar o CEP antes da resposta descarta a resposta atrasada', async () => {
    const responder = simularRespostaAdiada();
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.type(screen.getByLabelText('CEP'), '01001000');
    await usuario.clear(screen.getByLabelText('CEP'));
    await act(async () => responder(cepDaSe));

    expect(screen.getByLabelText('Rua')).toHaveValue('');
    expect(screen.getByLabelText('Bairro')).toHaveValue('');
  });
});

describe('checkout no modo raio: endereço achado com precisão, sem mapa (R6-9)', () => {
  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho();
    mapaRenderizado.atual = null;
  });

  it('com o endereço incompleto pede o que falta, sem mapa, sem taxa e sem chamar o serviço', async () => {
    const fetchSimulado = simularRespostasApi();
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);

    expect(screen.getByText(SEM_ENDERECO)).toBeVisible();
    expect(screen.queryByRole('group', { name: 'Mapa do local da entrega' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it('completo o endereço, localiza e calcula sozinho: taxa no resumo e "Continuar", sem mapa nem confirmação (p4)', async () => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await ateATaxa(usuario);

    expect(screen.getByText('Taxa de entrega: R$ 7,00')).toBeVisible();
    expect(taxaDoResumo()).toHaveTextContent('R$ 7,00');
    expect(screen.getByRole('status', { name: 'Total' })).toHaveTextContent('R$ 19,00');
    expect(botao('Continuar')).toBeVisible();
    expect(screen.queryByTestId('pino')).toBeNull();
    expect(mapaRenderizado.atual).toBeNull();
    expect(screen.queryByRole('button', { name: 'Confirmar local' })).toBeNull();
    expect(caminhoDaChamada(fetchSimulado, 1)).toBe('/localizacao');
    expect(corpoDaChamada(fetchSimulado, 1)).toEqual({
      endereco: { cep: '01001000', logradouro: 'Praça da Sé', numero: '10', bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' },
    });
    expect(caminhoDaChamada(fetchSimulado, 2)).toBe('/calculo');
    expect(corpoDaChamada(fetchSimulado, 2)).toEqual({ pontoEntrega: pontoLojaDeTeste });
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('trocar para a Retirada antes de localizar não chama o serviço de mapas', async () => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe]);
    const { usuario } = abrirCheckout();
    await ateOEndereco(usuario);
    await usuario.click(screen.getByRole('radio', { name: /Retirada no local/u }));
    await act(() => new Promise((seguir) => setTimeout(seguir, ESPERA_PARA_LOCALIZAR_MS + 200)));

    expect(fetchSimulado).toHaveBeenCalledTimes(1);
  });

  it('taxa zero da faixa aparece como grátis', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(0)]);
    const { usuario } = abrirCheckout();
    await ateATaxa(usuario);

    expect(screen.getByText('Taxa de entrega: Grátis')).toBeVisible();
  });

  it('fora do raio: mostra o aviso e a Retirada, sem "Continuar" (RF20)', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado], [200, foraDoRaio]);
    const { usuario } = abrirCheckout();
    await ateOEndereco(usuario);

    expect(await screen.findByText('Esta loja não entrega neste local.')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    await usuario.click(botao('Retirar na loja'));
    expect(screen.getByRole('radio', { name: /Retirada no local/u })).toBeChecked();
  });

  it('falha ao localizar: mostra a mensagem, não repete sozinho, e "Tentar de novo" localiza outra vez', async () => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe], [429, respostaErro('LIMITE_REQUISICOES', 'Muitas tentativas.')], [200, achado], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await ateOEndereco(usuario);

    expect(await screen.findByText('Muitas tentativas.')).toBeVisible();
    await act(() => new Promise((seguir) => setTimeout(seguir, ESPERA_PARA_LOCALIZAR_MS + 200)));
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    await usuario.click(botao('Tentar de novo'));
    expect(await screen.findByText(ENTREGAMOS)).toBeVisible();
    expect(screen.queryByText('Muitas tentativas.')).toBeNull();
  });

  it('falha no cálculo: "Tentar de novo" só calcula, sem localizar outra vez', async () => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe], [200, achado], [503, respostaErro('ERRO_INTERNO', 'Não deu agora.')], [503, respostaErro('ERRO_INTERNO', 'Ainda não deu.')], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await ateOEndereco(usuario);

    expect(await screen.findByText('Não deu agora.')).toBeVisible();
    await usuario.click(botao('Tentar de novo'));
    expect(await screen.findByText('Ainda não deu.')).toBeVisible();
    await usuario.click(botao('Tentar de novo'));
    expect(await screen.findByText(ENTREGAMOS)).toBeVisible();
    expect(caminhoDaChamada(fetchSimulado, 3)).toBe('/calculo');
  });

  it.each(['Rua', 'Número', 'Bairro', 'Cidade'])('mudar %s tira a taxa e calcula de novo para o endereço novo (S6-7)', async (campo) => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)], [200, achado], [200, atendido(1000)]);
    const { usuario } = abrirCheckout();
    await ateATaxa(usuario);
    await usuario.type(screen.getByLabelText(campo), '1');

    expect(screen.queryByText(ENTREGAMOS)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(taxaDoResumo()).toHaveTextContent('A calcular');
    expect(await screen.findByText('Taxa de entrega: R$ 10,00')).toBeVisible();
    expect(caminhoDaChamada(fetchSimulado, 3)).toBe('/localizacao');
  });

  it('mudar o CEP tira a taxa até haver outro CEP completo (S6-7)', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await ateATaxa(usuario);
    await usuario.type(screen.getByLabelText('CEP'), '{Backspace}');

    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(taxaDoResumo()).toHaveTextContent('A calcular');
    expect(screen.getByText(SEM_ENDERECO)).toBeVisible();
  });

  it.each(['Complemento', 'Ponto de referência'])('mudar %s não muda o local: a taxa continua', async (campo) => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await ateATaxa(usuario);
    await usuario.type(screen.getByLabelText(new RegExp(campo, 'u')), 'Fundos');

    expect(screen.getByText(ENTREGAMOS)).toBeVisible();
    expect(botao('Continuar')).toBeVisible();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('o local atrasado do endereço anterior não vale para o endereço mudado', async () => {
    let liberar: (resposta: Response) => void = () => {};
    const respostas = [
      new Response(JSON.stringify(cepDaSe), { status: 200 }),
      new Promise<Response>((resolver) => {
        liberar = resolver;
      }),
    ];
    const fetchSimulado = vi.fn(async () => respostas.shift());
    vi.stubGlobal('fetch', fetchSimulado);
    const { usuario } = abrirCheckout();
    await ateOEndereco(usuario);
    await waitFor(() => expect(fetchSimulado).toHaveBeenCalledTimes(2));
    await usuario.clear(screen.getByLabelText('Número'));
    await act(async () => liberar(new Response(JSON.stringify(achado), { status: 200 })));

    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    expect(screen.getByText(SEM_ENDERECO)).toBeVisible();
    expect(taxaDoResumo()).toHaveTextContent('A calcular');
  });

  it('a taxa atrasada do endereço anterior não vale para o endereço mudado', async () => {
    let liberar: (resposta: Response) => void = () => {};
    const respostas = [
      new Response(JSON.stringify(cepDaSe), { status: 200 }),
      new Response(JSON.stringify(achado), { status: 200 }),
      new Promise<Response>((resolver) => {
        liberar = resolver;
      }),
    ];
    const fetchSimulado = vi.fn(async () => respostas.shift());
    vi.stubGlobal('fetch', fetchSimulado);
    const { usuario } = abrirCheckout();
    await ateOEndereco(usuario);
    await waitFor(() => expect(fetchSimulado).toHaveBeenCalledTimes(3));
    expect(screen.getByText('Calculando a taxa de entrega…')).toBeVisible();
    await usuario.clear(screen.getByLabelText('Número'));
    await act(async () => liberar(new Response(JSON.stringify(atendido(700)), { status: 200 })));

    expect(screen.queryByText(ENTREGAMOS)).toBeNull();
    expect(taxaDoResumo()).toHaveTextContent('A calcular');
  });

  it('as coordenadas nunca vão para a URL (S6-6)', async () => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await ateATaxa(usuario);

    for (let indice = 0; indice < 3; indice += 1) {
      expect(chamadaFeita(fetchSimulado, indice).url).not.toMatch(/-23\.55|-46\.63|latitude|longitude/u);
    }
  });
});

describe('checkout no modo raio: endereço impreciso, marcado no mapa (p6, R6-9)', () => {
  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho();
    mapaRenderizado.atual = null;
  });

  it('abre o mapa na região, pede para marcar o local e não dá taxa nem "Continuar"', async () => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe], [200, aproximado]);
    const { usuario } = abrirCheckout();
    await ateOMapa(usuario);

    expect(screen.getByText(AVISO_APROXIMADO)).toBeVisible();
    await waitFor(() => expect(mapaRenderizado.atual).toMatchObject({ centro: pontoLojaDeTeste, zoom: 14 }));
    expect(mapaRenderizado.atual?.pino?.arrastavel).toBe(true);
    expect(screen.queryByRole('button', { name: 'Confirmar local' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(taxaDoResumo()).toHaveTextContent('A calcular');
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    await usuario.click(botao('Retirar na loja'));
    expect(screen.getByRole('radio', { name: /Retirada no local/u })).toBeChecked();
  });

  it('marcado o local, "Confirmar local" calcula a taxa por ele', async () => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe], [200, aproximado], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await ateOMapa(usuario);
    await usuario.click(botao('Tocar no mapa'));

    expect(screen.getByText(AVISO_MOVIDO)).toBeVisible();
    expect(taxaDoResumo()).toHaveTextContent('A calcular');
    await confirmarLocal(usuario);
    expect(await screen.findByText('Local confirmado.')).toBeVisible();
    expect(screen.queryByText(AVISO_MOVIDO)).toBeNull();
    expect(botao('Continuar')).toBeVisible();
    expect(corpoDaChamada(fetchSimulado, 2)).toEqual({ pontoEntrega: PONTO_SOLTO_NO_TESTE });
  });

  it('confirmado o local, um toque no mapa não mexe no pino; arrastar, sim, e pede nova confirmação', async () => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe], [200, aproximado], [200, atendido(700)], [200, atendido(1000)]);
    const { usuario } = abrirCheckout();
    await ateOLocalConfirmado(usuario);

    expect(screen.queryByRole('button', { name: 'Tocar no mapa' })).toBeNull();
    await usuario.click(botao('Soltar o pino'));
    expect(screen.queryByText('Local confirmado.')).toBeNull();
    expect(taxaDoResumo()).toHaveTextContent('A calcular');
    expect(mapaRenderizado.atual).toMatchObject({ centro: pontoLojaDeTeste });
    expect(mapaRenderizado.atual?.pino?.coordenadas).toEqual(PONTO_SOLTO_NO_TESTE);
    await confirmarLocal(usuario);
    expect(await screen.findByText('Taxa de entrega: R$ 10,00')).toBeVisible();
    expect(corpoDaChamada(fetchSimulado, 3)).toEqual({ pontoEntrega: PONTO_SOLTO_NO_TESTE });
  });

  it('corrigido o endereço para um que se acha com precisão, o mapa sai', async () => {
    simularRespostasApi([200, cepDaSe], [200, aproximado], [200, achado], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await ateOMapa(usuario);
    await usuario.type(screen.getByLabelText('Número'), '1');

    expect(screen.queryByTestId('pino')).toBeNull();
    expect(await screen.findByText(ENTREGAMOS)).toBeVisible();
    expect(screen.queryByTestId('pino')).toBeNull();
  });

  it('o pedido leva o ponto marcado pelo cliente', async () => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe], [200, aproximado], [200, atendido(700)], [201, pedidoCriado]);
    const { usuario } = abrirCheckout();
    await ateOLocalConfirmado(usuario);
    await usuario.click(botao('Continuar'));
    await usuario.click(screen.getByRole('radio', { name: /Cartão na entrega/u }));
    await usuario.click(botao('Finalizar pedido'));

    expect(corpoDaChamada(fetchSimulado, 3)).toMatchObject({ entrega: { pontoEntrega: PONTO_SOLTO_NO_TESTE, taxaEsperada: 700 } });
  });
});

describe('checkout no modo raio: "Usar minha localização" (p5, S6-12)', () => {
  const aparelho: Coordenadas = { latitude: -23.5614, longitude: -46.6558 };

  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho();
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'geolocation');
  });

  async function ateOBotao(usuario: Usuario) {
    await identificar(usuario);
    await escolherDelivery(usuario);
  }

  it('só pede a localização ao tocar o botão', async () => {
    const posicao = simularGps({ coords: aparelho });
    simularRespostasApi();
    const { usuario } = abrirCheckout();
    await ateOBotao(usuario);

    expect(posicao).not.toHaveBeenCalled();
  });

  it('preenche o que veio, pede para conferir e a taxa sai do endereço, não da posição do aparelho (R6-9)', async () => {
    simularGps({ coords: aparelho });
    const fetchSimulado = simularRespostasApi(
      [200, { situacao: 'encontrado', endereco: { ...enderecoDaSe, numero: '10' } }],
      [200, achado],
      [200, atendido(700)],
    );
    const { usuario } = abrirCheckout();
    await ateOBotao(usuario);
    await usuario.click(botao('Usar minha localização'));

    await waitFor(() => expect(screen.getByLabelText('Rua')).toHaveValue('Praça da Sé'));
    expect(screen.getByLabelText('CEP')).toHaveValue('01001-000');
    expect(screen.getByLabelText('Número')).toHaveValue('10');
    expect(screen.getByLabelText('Bairro')).toHaveValue('Sé');
    expect(await screen.findByText(ENTREGAMOS)).toBeVisible();
    expect(screen.getByText(AVISO_CONFERIR)).toBeVisible();
    expect(screen.queryByTestId('pino')).toBeNull();
    expect(caminhoDaChamada(fetchSimulado, 0)).toBe('/endereco-por-localizacao');
    expect(corpoDaChamada(fetchSimulado, 0)).toEqual({ coordenadas: aparelho });
    expect(corpoDaChamada(fetchSimulado, 2)).toEqual({ pontoEntrega: pontoLojaDeTeste });
  });

  it('endereço incompleto: espera o cliente completar, sem taxa', async () => {
    simularGps({ coords: aparelho });
    const fetchSimulado = simularRespostasApi([200, { situacao: 'encontrado', endereco: { ...enderecoDaSe, numero: null } }]);
    const { usuario } = abrirCheckout();
    await ateOBotao(usuario);
    await usuario.click(botao('Usar minha localização'));

    expect(await screen.findByText(AVISO_CONFERIR)).toBeVisible();
    expect(screen.getByText(SEM_ENDERECO)).toBeVisible();
    expect(fetchSimulado).toHaveBeenCalledTimes(1);
  });

  it('a taxa do endereço anterior não chega depois da posição do aparelho', async () => {
    simularGps({ coords: aparelho });
    const responder = simularRespostaAdiada();
    guardarCliente([{ cep: '01001000', logradouro: 'Praça da Sé', numero: '10', complemento: null, pontoReferencia: null, bairro: 'Sé', cidade: 'São Paulo', uf: 'SP', pontoEntrega: pontoLojaDeTeste }]);
    const { usuario } = abrirCheckout();
    await ateOBotao(usuario);
    await usuario.click(screen.getByRole('radio', { name: /Praça da Sé/u }));
    await usuario.click(botao('Usar minha localização'));
    await act(async () => responder(atendido(1100)));

    expect(screen.queryByText(ENTREGAMOS)).toBeNull();
    expect(taxaDoResumo()).toHaveTextContent('A calcular');
  });

  it('endereço não encontrado: pede para digitar o endereço', async () => {
    simularGps({ coords: aparelho });
    simularRespostasApi([200, { situacao: 'nao_encontrado' }]);
    const { usuario } = abrirCheckout();
    await ateOBotao(usuario);
    await usuario.click(botao('Usar minha localização'));

    expect(await screen.findByText('Não achamos o endereço deste ponto. Digite o endereço.')).toBeVisible();
    expect(screen.getByLabelText('Rua')).toHaveValue('');
  });

  it('o serviço de endereço falhando mostra a mensagem e libera o botão', async () => {
    simularGps({ coords: aparelho });
    simularRespostasApi([503, respostaErro('ERRO_INTERNO', 'Sem resposta agora.')]);
    const { usuario } = abrirCheckout();
    await ateOBotao(usuario);
    await usuario.click(botao('Usar minha localização'));

    expect(await screen.findByText('Sem resposta agora.')).toBeVisible();
    expect(botao('Usar minha localização')).toBeEnabled();
  });

  it('permissão negada: aviso curto e o cliente segue pelo CEP, sem chamar a API', async () => {
    simularGps('negado');
    const fetchSimulado = simularRespostasApi();
    const { usuario } = abrirCheckout();
    await ateOBotao(usuario);
    await usuario.click(botao('Usar minha localização'));

    expect(await screen.findByText('Não conseguimos pegar a localização do aparelho. Digite o CEP para continuar.')).toBeVisible();
    expect(fetchSimulado).not.toHaveBeenCalled();
    expect(screen.getByLabelText('CEP')).toBeEnabled();
    expect(botao('Usar minha localização')).toBeEnabled();
  });

  it('aparelho sem localização: o mesmo aviso', async () => {
    simularRespostasApi();
    const { usuario } = abrirCheckout();
    await ateOBotao(usuario);
    await usuario.click(botao('Usar minha localização'));

    expect(await screen.findByText(/Não conseguimos pegar a localização do aparelho/u)).toBeVisible();
  });
});

describe('checkout no modo raio: finalizar (RF05, seção 5.6, p19, p23)', () => {
  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho();
  });

  const botaoFinalizar = () => botao('Finalizar pedido');

  it('o pedido leva o endereço em texto, o ponto dele e a taxa esperada', async () => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)], [201, pedidoCriado]);
    const { usuario } = abrirCheckout();
    await ateOPagamento(usuario);
    await usuario.click(botaoFinalizar());

    expect(corpoDaChamada(fetchSimulado, 3)).toMatchObject({
      chaveIdempotencia: CHAVE,
      entrega: {
        tipo: 'delivery',
        pontoEntrega: pontoLojaDeTeste,
        taxaEsperada: 700,
        endereco: { cep: '01001000', logradouro: 'Praça da Sé', numero: '10', bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' },
      },
    });
    await waitFor(() => expect(roteadorSimulado.replace).toHaveBeenCalled());
  });

  it('o endereço do pedido criado fica no aparelho com o ponto, e nunca com a taxa (p13)', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)], [201, pedidoCriado]);
    const { usuario } = abrirCheckout();
    await ateOPagamento(usuario);
    await usuario.click(botaoFinalizar());

    await waitFor(() => expect(registroGuardado().enderecos).toHaveLength(1));
    expect(registroGuardado().enderecos[0]).toMatchObject({ cep: '01001000', numero: '10', pontoEntrega: pontoLojaDeTeste });
    expect(String(localStorage.getItem(`projetolanche:cliente:${SLUG}`))).not.toMatch(/taxa|700/u);
  });

  it('apagar um campo obrigatório tira a taxa e o "Continuar", e diz o que falta', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await ateATaxa(usuario);
    await usuario.clear(screen.getByLabelText('Rua'));

    expect(screen.getByText(SEM_ENDERECO)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(screen.getByText('Conclua a entrega para escolher o pagamento.')).toBeVisible();
  });

  it('TAXA_ENTREGA_ALTERADA recalcula pelo mesmo ponto, mostra a taxa nova com o aviso e o envio seguinte a leva (p23)', async () => {
    const mensagem = 'A taxa de entrega mudou. Confira o valor e confirme de novo.';
    const fetchSimulado = simularRespostasApi(
      [200, cepDaSe],
      [200, achado],
      [200, atendido(700)],
      [409, respostaErro('TAXA_ENTREGA_ALTERADA', mensagem)],
      [200, atendido(900)],
      [201, pedidoCriado],
    );
    const { usuario } = abrirCheckout();
    await ateOPagamento(usuario);
    await usuario.click(botaoFinalizar());

    expect(await screen.findByText(mensagem)).toBeVisible();
    await waitFor(() => expect(taxaDoResumo()).toHaveTextContent('R$ 9,00'));
    expect(caminhoDaChamada(fetchSimulado, 4)).toBe('/calculo');
    expect(corpoDaChamada(fetchSimulado, 4)).toEqual({ pontoEntrega: pontoLojaDeTeste });
    expect(botaoFinalizar()).toBeEnabled();
    await usuario.click(botaoFinalizar());

    expect(corpoDaChamada(fetchSimulado, 5)).toMatchObject({ chaveIdempotencia: CHAVE, entrega: { taxaEsperada: 900, pontoEntrega: pontoLojaDeTeste } });
  });

  it('TAXA_ENTREGA_ALTERADA e o novo cálculo fora do raio: volta ao passo do endereço só com a Retirada', async () => {
    simularRespostasApi(
      [200, cepDaSe],
      [200, achado],
      [200, atendido(700)],
      [409, respostaErro('TAXA_ENTREGA_ALTERADA', 'A taxa mudou.')],
      [200, foraDoRaio],
    );
    const { usuario } = abrirCheckout();
    await ateOPagamento(usuario);
    await usuario.click(botaoFinalizar());

    expect(await screen.findByText('Esta loja não entrega neste local.')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(botao('Retirar na loja')).toBeVisible();
  });

  it('ENDERECO_FORA_DO_RAIO deixa só a Retirada, com o aviso do servidor', async () => {
    const mensagem = 'Este endereço está fora da área de entrega. Você pode retirar na loja.';
    simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)], [422, respostaErro('ENDERECO_FORA_DO_RAIO', mensagem)]);
    const { usuario } = abrirCheckout();
    await ateOPagamento(usuario);
    await usuario.click(botaoFinalizar());

    expect(await screen.findByText(/fora da área de entrega/u)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Retirar na loja' })).toHaveLength(1);
    await usuario.click(botao('Retirar na loja'));
    expect(screen.getByRole('radio', { name: /Retirada no local/u })).toBeChecked();
  });

  it('MODO_ENTREGA_DIFERENTE na criação volta ao passo do endereço, sem apagar o texto (S6-14)', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)], [409, respostaErro('MODO_ENTREGA_DIFERENTE', 'O modo mudou.')]);
    const { usuario } = abrirCheckout();
    await ateOPagamento(usuario);
    await usuario.click(botaoFinalizar());

    expect(roteadorSimulado.refresh).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('A forma de calcular a entrega desta loja mudou. Confira o endereço e a taxa.')).toBeVisible();
    await escolherDelivery(usuario);
    expect(screen.getByLabelText('Número')).toHaveValue('10');
  });

  it('o resumo da entrega concluída mostra o endereço e permite alterar', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await ateATaxa(usuario);
    await usuario.click(botao('Continuar'));

    expect(screen.getByText('Praça da Sé, 10')).toBeVisible();
    await usuario.click(botao('Alterar a entrega'));
    expect(screen.getByText(ENTREGAMOS)).toBeVisible();
  });
});

describe('checkout no modo raio: estados de espera e textos', () => {
  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho();
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'geolocation');
  });

  const girando = (elemento: HTMLElement) => elemento.querySelector('[data-girador]') !== null;

  it('sem endereço lembrado não há a lista de escolha', async () => {
    simularRespostasApi();
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);

    expect(screen.queryByRole('radio', { name: 'Outro endereço' })).toBeNull();
    expect(screen.queryByText('Endereços usados nesta loja')).toBeNull();
  });

  it('a opção Delivery diz como a taxa é calculada em cada modo', async () => {
    simularRespostasApi();
    const raio = abrirCheckout();
    await identificar(raio.usuario);
    expect(screen.getByRole('radio', { name: /Taxa pela distância até o local/u })).toBeVisible();
  });

  it('no modo bairro a opção Delivery fala do bairro', async () => {
    simularRespostasApi();
    const { usuario } = abrirCheckout({ modoEntrega: 'bairro' });
    await identificar(usuario);

    expect(screen.getByRole('radio', { name: /Taxa pelo bairro do endereço/u })).toBeVisible();
  });

  it('enquanto localiza o endereço mostra "Calculando…"', async () => {
    const responder = simularRespostaAdiada();
    guardarCliente([{ cep: '01001000', logradouro: 'Praça da Sé', numero: '10', complemento: null, pontoReferencia: null, bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' }]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.click(screen.getByRole('radio', { name: /Praça da Sé/u }));

    expect(girando(screen.getByText('Calculando a taxa de entrega…'))).toBe(true);
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    expect(screen.getByText('Calculando a taxa de entrega…')).toBeVisible();
    await act(async () => responder(aproximado));
    expect(screen.queryByText('Calculando a taxa de entrega…')).toBeNull();
    expect(screen.getByTestId('pino')).toBeVisible();
  });

  it('enquanto busca a localização do aparelho, o botão gira e fica desabilitado', async () => {
    Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: vi.fn() }, configurable: true });
    simularRespostasApi();
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    expect(girando(botao('Usar minha localização'))).toBe(false);
    await usuario.click(botao('Usar minha localização'));

    expect(girando(botao('Buscando sua localização…'))).toBe(true);
    expect(botao('Buscando sua localização…')).toBeDisabled();
  });

  it('pede a posição recente e precisa, com tempo limite', async () => {
    const getCurrentPosition = simularGps({ coords: pontoLojaDeTeste });
    simularRespostasApi([200, { situacao: 'nao_encontrado' }]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.click(botao('Usar minha localização'));

    expect(getCurrentPosition).toHaveBeenCalledWith(expect.any(Function), expect.any(Function), { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  });

  it('enquanto calcula a taxa mostra "Calculando…", ao confirmar e ao reutilizar um endereço com ponto', async () => {
    const responder = simularRespostaAdiada();
    guardarCliente([{ cep: '01001000', logradouro: 'Praça da Sé', numero: '10', complemento: null, pontoReferencia: null, bairro: 'Sé', cidade: 'São Paulo', uf: 'SP', pontoEntrega: pontoLojaDeTeste }]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.click(screen.getByRole('radio', { name: /Praça da Sé/u }));

    expect(screen.getByText('Calculando a taxa de entrega…')).toBeVisible();
    await act(async () => responder(atendido(700)));
    expect(screen.queryByText('Calculando a taxa de entrega…')).toBeNull();
  });

  it('ao confirmar o local mostra "Calculando…" até a resposta', async () => {
    let liberar: (resposta: Response) => void = () => {};
    const respostas = [
      new Response(JSON.stringify(cepDaSe), { status: 200 }),
      new Response(JSON.stringify(aproximado), { status: 200 }),
      new Promise<Response>((resolver) => {
        liberar = resolver;
      }),
    ];
    vi.stubGlobal('fetch', vi.fn(async () => respostas.shift()));
    const { usuario } = abrirCheckout();
    await ateOMapa(usuario);
    await usuario.click(botao('Tocar no mapa'));
    await confirmarLocal(usuario);

    expect(screen.getByText('Calculando a taxa de entrega…')).toBeVisible();
    await act(async () => liberar(new Response(JSON.stringify(atendido(700)), { status: 200 })));
    expect(await screen.findByText('Local confirmado.')).toBeVisible();
  });
});

describe('checkout no modo raio: respostas atrasadas e erros (p6, S6-14)', () => {
  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho();
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'geolocation');
  });

  it('MODO_ENTREGA_DIFERENTE ao calcular a taxa relê a loja e avisa a troca', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado], [409, respostaErro('MODO_ENTREGA_DIFERENTE', 'O modo mudou.')]);
    const { usuario } = abrirCheckout();
    await ateOEndereco(usuario);

    expect(await screen.findByText('A forma de calcular a entrega desta loja mudou. Confira o endereço e a taxa.')).toBeVisible();
    expect(roteadorSimulado.refresh).toHaveBeenCalledTimes(1);
  });

  it('a reconferência da taxa que falha não apaga o resumo: o envio seguinte tenta de novo', async () => {
    const fetchSimulado = simularRespostasApi(
      [200, cepDaSe],
      [200, achado],
      [200, atendido(700)],
      [409, respostaErro('TAXA_ENTREGA_ALTERADA', 'A taxa mudou.')],
      [503, respostaErro('ERRO_INTERNO', 'Sem resposta agora.')],
    );
    const { usuario } = abrirCheckout();
    await ateOPagamento(usuario);
    await usuario.click(botao('Finalizar pedido'));

    expect(await screen.findByText('A taxa mudou.')).toBeVisible();
    await waitFor(() => expect(fetchSimulado).toHaveBeenCalledTimes(5));
    expect(taxaDoResumo()).toHaveTextContent('R$ 7,00');
    expect(screen.queryByText('Sem resposta agora.')).toBeNull();
    expect(botao('Finalizar pedido')).toBeEnabled();
  });

  it('o erro atrasado do CEP que o cliente já apagou é descartado', async () => {
    let recusar: (erro: Error) => void = () => {};
    vi.stubGlobal('fetch', vi.fn(() => new Promise((_resolver, rejeitar) => { recusar = rejeitar; })));
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.type(screen.getByLabelText('CEP'), '01001000');
    await usuario.clear(screen.getByLabelText('CEP'));
    await act(async () => recusar(new TypeError('Failed to fetch')));

    expect(screen.queryByText(/Não foi possível concluir agora/u)).toBeNull();
  });

  it('a posição do aparelho que chega depois de o cliente trocar de endereço é descartada', async () => {
    let entregar: (posicao: unknown) => void = () => {};
    const getCurrentPosition = vi.fn((sucesso: (posicao: unknown) => void) => {
      entregar = sucesso;
    });
    Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true });
    const fetchSimulado = simularRespostasApi();
    guardarCliente([{ cep: '01001000', logradouro: 'Praça da Sé', numero: '12-B', complemento: null, pontoReferencia: null, bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' }]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.click(screen.getByRole('radio', { name: 'Outro endereço' }));
    await usuario.click(botao('Usar minha localização'));
    await usuario.click(screen.getByRole('radio', { name: /Praça da Sé/u }));
    await act(async () => entregar({ coords: { latitude: -23.5614, longitude: -46.6558 } }));

    expect(screen.queryByTestId('pino')).toBeNull();
    expect(fetchSimulado).not.toHaveBeenCalled();
    expect(botao('Usar minha localização')).toBeEnabled();
  });

  it('lembrado de antes da rc.3, com número fora do formato, preenche o texto mas não localiza sozinho', async () => {
    const fetchSimulado = simularRespostasApi();
    guardarCliente([{ cep: '01001000', logradouro: 'Praça da Sé', numero: '12-B', complemento: null, pontoReferencia: null, bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' }]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.click(screen.getByRole('radio', { name: /Praça da Sé/u }));

    expect(screen.getByLabelText('Rua')).toHaveValue('Praça da Sé');
    expect(fetchSimulado).not.toHaveBeenCalled();
    expect(screen.getByText(SEM_ENDERECO)).toBeVisible();
  });
});

describe('checkout no modo raio: endereço lembrado no aparelho (p13)', () => {
  const lembradoComPonto = {
    cep: '01001000',
    logradouro: 'Praça da Sé',
    numero: '10',
    complemento: null,
    pontoReferencia: null,
    bairro: 'Sé',
    cidade: 'São Paulo',
    uf: 'SP',
    pontoEntrega: pontoLojaDeTeste,
  };
  const lembradoSemPonto = { ...lembradoComPonto, pontoEntrega: undefined };

  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho();
  });

  it('reutilizado, recalcula a taxa pelo ponto guardado, sem abrir o mapa', async () => {
    const fetchSimulado = simularRespostasApi([200, atendido(1100)]);
    guardarCliente([lembradoComPonto]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.click(screen.getByRole('radio', { name: /Praça da Sé/u }));

    expect(await screen.findByText('Taxa de entrega: R$ 11,00')).toBeVisible();
    expect(screen.queryByTestId('pino')).toBeNull();
    expect(caminhoDaChamada(fetchSimulado, 0)).toBe('/calculo');
    expect(corpoDaChamada(fetchSimulado, 0)).toEqual({ pontoEntrega: pontoLojaDeTeste });
    expect(screen.queryByRole('button', { name: 'Confirmar local' })).toBeNull();
    expect(screen.getByLabelText('Rua')).toHaveValue('Praça da Sé');
  });

  it('reutilizado e agora fora do raio: oferece a Retirada', async () => {
    simularRespostasApi([200, foraDoRaio]);
    guardarCliente([lembradoComPonto]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.click(screen.getByRole('radio', { name: /Praça da Sé/u }));

    expect(await screen.findByText('Esta loja não entrega neste local.')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
  });

  it('lembrado sem ponto (de loja no modo bairro) abre como endereço novo: localiza e, impreciso, pede o pino', async () => {
    const fetchSimulado = simularRespostasApi([200, aproximado]);
    guardarCliente([lembradoSemPonto]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.click(screen.getByRole('radio', { name: /Praça da Sé/u }));

    expect(await screen.findByText(AVISO_APROXIMADO)).toBeVisible();
    expect(caminhoDaChamada(fetchSimulado, 0)).toBe('/localizacao');
    expect(screen.queryByRole('button', { name: 'Confirmar local' })).toBeNull();
    await usuario.click(botao('Soltar o pino'));
    expect(botao('Confirmar local')).toBeVisible();
    expect(screen.getByLabelText('Rua')).toHaveValue('Praça da Sé');
  });

  it('reutilizado, se o cálculo falha mostra a mensagem e "Tentar de novo" calcula outra vez', async () => {
    simularRespostasApi([503, respostaErro('ERRO_INTERNO', 'Sem resposta agora.')], [200, atendido(1100)]);
    guardarCliente([lembradoComPonto]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.click(screen.getByRole('radio', { name: /Praça da Sé/u }));

    expect(await screen.findByText('Sem resposta agora.')).toBeVisible();
    await usuario.click(botao('Tentar de novo'));
    expect(await screen.findByText('Taxa de entrega: R$ 11,00')).toBeVisible();
  });

  it('"Outro endereço" volta ao formulário vazio, sem pino', async () => {
    simularRespostasApi([200, atendido(1100)]);
    guardarCliente([lembradoComPonto]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.click(screen.getByRole('radio', { name: /Praça da Sé/u }));
    await screen.findByText('Entregamos neste endereço.');
    await usuario.click(screen.getByRole('radio', { name: 'Outro endereço' }));

    expect(screen.getByLabelText('Rua')).toHaveValue('');
    expect(screen.queryByTestId('pino')).toBeNull();
    expect(screen.queryByText('Entregamos neste endereço.')).toBeNull();
  });

  it('trocar para outro endereço enquanto o cálculo do anterior não voltou descarta a resposta atrasada', async () => {
    const responder = simularRespostaAdiada();
    guardarCliente([lembradoComPonto]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.click(screen.getByRole('radio', { name: /Praça da Sé/u }));
    await usuario.click(screen.getByRole('radio', { name: 'Outro endereço' }));
    await act(async () => responder(atendido(1100)));

    expect(screen.queryByText('Entregamos neste endereço.')).toBeNull();
    expect(taxaDoResumo()).toHaveTextContent('A calcular');
  });
});

describe('checkout: troca do modo de entrega com a tela aberta, do bairro para o raio (S6-14)', () => {
  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho();
  });

  it('o texto digitado no bairro segue para o raio, o Delivery fica disponível e a taxa se refaz sozinha', async () => {
    simularRespostasApi([409, respostaErro('MODO_ENTREGA_DIFERENTE', 'O modo mudou.')], [200, achado], [200, atendido(700)]);
    const { usuario, tela } = abrirCheckout({ modoEntrega: 'bairro' });
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.type(screen.getByLabelText('CEP'), '01001000');
    expect(await screen.findByText('A forma de calcular a entrega desta loja mudou. Confira o endereço e a taxa.')).toBeVisible();

    tela.rerender(<TelaCheckout loja={{ ...cardapioLancheDoZe.loja, slug: SLUG, pedidoMinimo: 0, modoEntrega: 'raio' }} />);
    expect(screen.getByRole('radio', { name: /Retirada no local/u })).not.toBeChecked();
    await escolherDelivery(usuario);

    expect(screen.getByLabelText('CEP')).toHaveValue('01001-000');
    expect(screen.getByRole('status', { name: 'Taxa de entrega' })).toHaveTextContent('A calcular');
  });
});
