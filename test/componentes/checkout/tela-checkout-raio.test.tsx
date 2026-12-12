import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { linhaDoItem, novoCarrinho } from '@/carrinho/carrinho';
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

/* Checkout no modo raio: endereço, pino, "Usar minha localização" e taxa da faixa (F85; RF05, RF16, RF20). */

const CHAVE = '3b241101-e2bb-4255-8caf-4136c566a962';
const SLUG = 'lanche-do-ze';
const AVISO_ACHADO = 'Confira se o pino está no local da entrega.';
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

async function localizar(usuario: Usuario) {
  await usuario.click(botao('Localizar no mapa'));
  await screen.findByTestId('pino');
}

async function confirmarLocal(usuario: Usuario) {
  await usuario.click(botao('Confirmar local'));
}

/** Do início até o pino confirmado e a taxa na tela. */
async function ateOLocalConfirmado(usuario: Usuario) {
  await identificar(usuario);
  await escolherDelivery(usuario);
  await preencherEndereco(usuario);
  await localizar(usuario);
  await confirmarLocal(usuario);
  await screen.findByText('Local confirmado.');
}

async function ateOPagamento(usuario: Usuario) {
  await ateOLocalConfirmado(usuario);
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

describe('checkout no modo raio: pino e confirmação do local (p6, p19)', () => {
  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho();
    mapaRenderizado.atual = null;
  });

  it('antes de localizar não há mapa nem "Confirmar local", e a Retirada é oferecida', async () => {
    simularRespostasApi([200, cepDaSe]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await preencherEndereco(usuario);

    expect(screen.queryByRole('group', { name: 'Mapa do local da entrega' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Confirmar local' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    await usuario.click(botao('Retirar na loja'));
    expect(screen.getByRole('radio', { name: /Retirada no local/u })).toBeChecked();
  });

  it('"Localizar no mapa" fica desabilitado com o endereço incompleto', async () => {
    simularRespostasApi();
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);

    expect(botao('Localizar no mapa')).toBeDisabled();
  });

  it('endereço encontrado: o pino abre nele, com o aviso de conferir', async () => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe], [200, achado]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await preencherEndereco(usuario);
    await localizar(usuario);

    expect(screen.getByText(AVISO_ACHADO)).toBeVisible();
    expect(screen.getByTestId('pino')).toHaveTextContent(`${pontoLojaDeTeste.latitude},${pontoLojaDeTeste.longitude}`);
    expect(mapaRenderizado.atual?.pino?.arrastavel).toBe(true);
    expect(caminhoDaChamada(fetchSimulado, 1)).toBe('/localizacao');
    expect(corpoDaChamada(fetchSimulado, 1)).toEqual({
      endereco: { cep: '01001000', logradouro: 'Praça da Sé', numero: '10', bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' },
    });
  });

  it('endereço aproximado: avisa para arrastar o pino até o local', async () => {
    simularRespostasApi([200, cepDaSe], [200, aproximado]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await preencherEndereco(usuario);
    await localizar(usuario);

    expect(screen.getByText(AVISO_APROXIMADO)).toBeVisible();
  });

  it('endereço aproximado só se confirma depois de o cliente levar o pino: ele pode ter aberto na própria loja (p6)', async () => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe], [200, aproximado], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await preencherEndereco(usuario);
    await localizar(usuario);
    expect(screen.queryByRole('button', { name: 'Confirmar local' })).toBeNull();

    await usuario.click(botao('Tocar no mapa'));
    await confirmarLocal(usuario);

    expect(await screen.findByText('Local confirmado.')).toBeVisible();
    expect(corpoDaChamada(fetchSimulado, 2)).toEqual({ pontoEntrega: PONTO_SOLTO_NO_TESTE });
  });

  it('confirmado o local, um toque no mapa não mexe no pino; arrastar, sim', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await preencherEndereco(usuario);
    await localizar(usuario);
    expect(botao('Tocar no mapa')).toBeVisible();
    await confirmarLocal(usuario);
    await screen.findByText('Local confirmado.');

    expect(screen.queryByRole('button', { name: 'Tocar no mapa' })).toBeNull();
    expect(botao('Soltar o pino')).toBeVisible();
  });

  it('falha ao localizar: mostra a mensagem e o botão serve para tentar de novo', async () => {
    simularRespostasApi([200, cepDaSe], [429, respostaErro('LIMITE_REQUISICOES', 'Muitas tentativas.')], [200, achado]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await preencherEndereco(usuario);
    await usuario.click(botao('Localizar no mapa'));

    expect(await screen.findByText('Muitas tentativas.')).toBeVisible();
    await localizar(usuario);
    expect(screen.queryByText('Muitas tentativas.')).toBeNull();
  });

  it('o Delivery não fecha sem "Confirmar local": o pino solto não dá taxa nem "Continuar"', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await preencherEndereco(usuario);
    await localizar(usuario);

    expect(botao('Confirmar local')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(screen.getByRole('status', { name: 'Taxa de entrega' })).toHaveTextContent('A calcular');
  });

  it('confirmado o local, a taxa da faixa vai ao resumo e "Continuar" aparece (p4)', async () => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await ateOLocalConfirmado(usuario);

    expect(screen.getByText('Taxa de entrega: R$ 7,00')).toBeVisible();
    expect(taxaDoResumo()).toHaveTextContent('R$ 7,00');
    expect(screen.getByRole('status', { name: 'Total' })).toHaveTextContent('R$ 19,00');
    expect(botao('Continuar')).toBeVisible();
    expect(caminhoDaChamada(fetchSimulado, 2)).toBe('/calculo');
    expect(corpoDaChamada(fetchSimulado, 2)).toEqual({ pontoEntrega: pontoLojaDeTeste });
    expect(screen.queryByText(AVISO_ACHADO)).toBeNull();
  });

  it('taxa zero da faixa aparece como grátis', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(0)]);
    const { usuario } = abrirCheckout();
    await ateOLocalConfirmado(usuario);

    expect(screen.getByText('Taxa de entrega: Grátis')).toBeVisible();
  });

  it('fora do raio: mostra o aviso e a Retirada, sem "Continuar" (RF20)', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado], [200, foraDoRaio]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await preencherEndereco(usuario);
    await localizar(usuario);
    await confirmarLocal(usuario);

    expect(await screen.findByText('Esta loja não entrega neste local.')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    await usuario.click(botao('Retirar na loja'));
    expect(screen.getByRole('radio', { name: /Retirada no local/u })).toBeChecked();
  });

  it('falha no cálculo: mostra a mensagem e "Tentar de novo" calcula outra vez', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado], [503, respostaErro('ERRO_INTERNO', 'Não deu agora.')], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await preencherEndereco(usuario);
    await localizar(usuario);
    await confirmarLocal(usuario);

    expect(await screen.findByText('Não deu agora.')).toBeVisible();
    await usuario.click(botao('Tentar de novo'));
    expect(await screen.findByText('Local confirmado.')).toBeVisible();
  });

  it('arrastar o pino de novo invalida a taxa até confirmar outra vez (p6)', async () => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)], [200, atendido(1000)]);
    const { usuario } = abrirCheckout();
    await ateOLocalConfirmado(usuario);
    await usuario.click(botao('Soltar o pino'));

    expect(screen.queryByText('Local confirmado.')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(taxaDoResumo()).toHaveTextContent('A calcular');
    expect(screen.getByTestId('pino')).toHaveTextContent(`${PONTO_SOLTO_NO_TESTE.latitude},${PONTO_SOLTO_NO_TESTE.longitude}`);
    await confirmarLocal(usuario);
    expect(await screen.findByText('Taxa de entrega: R$ 10,00')).toBeVisible();
    expect(corpoDaChamada(fetchSimulado, 3)).toEqual({ pontoEntrega: PONTO_SOLTO_NO_TESTE });
  });

  it.each(['Rua', 'Número', 'Bairro', 'Cidade'])('mudar %s depois de confirmar invalida a taxa e mantém o pino (S6-7)', async (campo) => {
    simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)], [200, atendido(1000)]);
    const { usuario } = abrirCheckout();
    await ateOLocalConfirmado(usuario);
    await usuario.type(screen.getByLabelText(campo), '1');

    expect(screen.queryByText('Local confirmado.')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(taxaDoResumo()).toHaveTextContent('A calcular');
    expect(screen.getByTestId('pino')).toBeVisible();
    await confirmarLocal(usuario);
    expect(await screen.findByText('Taxa de entrega: R$ 10,00')).toBeVisible();
  });

  it('mudar o CEP depois de confirmar tira o pino e a taxa até localizar de novo (S6-7)', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await ateOLocalConfirmado(usuario);
    await usuario.type(screen.getByLabelText('CEP'), '{Backspace}');

    expect(screen.queryByTestId('pino')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(taxaDoResumo()).toHaveTextContent('A calcular');
    expect(botao('Localizar no mapa')).toBeVisible();
  });

  it.each(['Complemento', 'Ponto de referência'])('mudar %s não muda o local: a taxa continua', async (campo) => {
    simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await ateOLocalConfirmado(usuario);
    await usuario.type(screen.getByLabelText(new RegExp(campo, 'u')), 'Fundos');

    expect(screen.getByText('Local confirmado.')).toBeVisible();
    expect(botao('Continuar')).toBeVisible();
  });

  it('a taxa atrasada do endereço anterior não vale para o endereço mudado', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await preencherEndereco(usuario);
    await localizar(usuario);
    const responder = simularRespostaAdiada();
    await confirmarLocal(usuario);
    await usuario.type(screen.getByLabelText('Número'), '1');
    await act(async () => {
      responder(atendido(700));
      await Promise.resolve();
    });

    expect(screen.queryByText('Local confirmado.')).toBeNull();
    expect(taxaDoResumo()).toHaveTextContent('A calcular');
  });

  it('o local atrasado do endereço anterior não põe pino no endereço mudado, e dá para localizar de novo', async () => {
    simularRespostasApi([200, cepDaSe]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await preencherEndereco(usuario);
    const responder = simularRespostaAdiada();
    await usuario.click(botao('Localizar no mapa'));
    await usuario.type(screen.getByLabelText('Número'), '1');
    await act(async () => {
      responder(achado);
      await Promise.resolve();
    });

    expect(screen.queryByTestId('pino')).toBeNull();
    expect(botao('Localizar no mapa')).toBeEnabled();
  });

  it('o mapa não recentra ao arrastar o pino (só ao localizar)', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await preencherEndereco(usuario);
    await localizar(usuario);
    expect(mapaRenderizado.atual).toMatchObject({ centro: pontoLojaDeTeste, zoom: 17 });
    await usuario.click(botao('Soltar o pino'));

    expect(mapaRenderizado.atual).toMatchObject({ centro: pontoLojaDeTeste });
    expect(mapaRenderizado.atual?.pino?.coordenadas).toEqual(PONTO_SOLTO_NO_TESTE);
  });

  it('endereço aproximado abre o mapa na região, com zoom mais aberto', async () => {
    simularRespostasApi([200, cepDaSe], [200, aproximado]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await preencherEndereco(usuario);
    await localizar(usuario);

    expect(mapaRenderizado.atual?.zoom).toBe(14);
  });

  it('as coordenadas nunca vão para a URL (S6-6)', async () => {
    const fetchSimulado = simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await ateOLocalConfirmado(usuario);

    for (let indice = 0; indice < 3; indice += 1) {
      expect(chamadaFeita(fetchSimulado, indice).url).not.toMatch(/-23\.55|-46\.63|latitude|longitude/u);
    }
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

  it('preenche o que veio, põe o pino no aparelho e não confirma sozinho', async () => {
    simularGps({ coords: aparelho });
    const fetchSimulado = simularRespostasApi([200, { situacao: 'encontrado', endereco: { ...enderecoDaSe, numero: '10' } }]);
    const { usuario } = abrirCheckout();
    await ateOBotao(usuario);
    await usuario.click(botao('Usar minha localização'));

    await waitFor(() => expect(screen.getByLabelText('Rua')).toHaveValue('Praça da Sé'));
    expect(screen.getByLabelText('CEP')).toHaveValue('01001-000');
    expect(screen.getByLabelText('Número')).toHaveValue('10');
    expect(screen.getByLabelText('Bairro')).toHaveValue('Sé');
    expect(screen.getByTestId('pino')).toHaveTextContent(`${aparelho.latitude},${aparelho.longitude}`);
    expect(botao('Confirmar local')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(caminhoDaChamada(fetchSimulado, 0)).toBe('/endereco-por-localizacao');
    expect(corpoDaChamada(fetchSimulado, 0)).toEqual({ coordenadas: aparelho });
    expect(fetchSimulado).toHaveBeenCalledTimes(1);
  });

  it('endereço não encontrado: mantém o pino e pede para digitar o endereço', async () => {
    simularGps({ coords: aparelho });
    simularRespostasApi([200, { situacao: 'nao_encontrado' }]);
    const { usuario } = abrirCheckout();
    await ateOBotao(usuario);
    await usuario.click(botao('Usar minha localização'));

    expect(await screen.findByText('Não achamos o endereço deste ponto. Digite o endereço.')).toBeVisible();
    expect(screen.getByTestId('pino')).toHaveTextContent(`${aparelho.latitude}`);
    expect(screen.getByLabelText('Rua')).toHaveValue('');
  });

  it('o serviço de endereço falhando também mantém o pino e mostra a mensagem', async () => {
    simularGps({ coords: aparelho });
    simularRespostasApi([503, respostaErro('ERRO_INTERNO', 'Sem resposta agora.')]);
    const { usuario } = abrirCheckout();
    await ateOBotao(usuario);
    await usuario.click(botao('Usar minha localização'));

    expect(await screen.findByText('Sem resposta agora.')).toBeVisible();
    expect(screen.getByTestId('pino')).toBeVisible();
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

  it('digitar outro CEP depois move o endereço e "Localizar no mapa" leva o pino ao novo local (S6-7)', async () => {
    simularGps({ coords: aparelho });
    simularRespostasApi([200, { situacao: 'nao_encontrado' }], [200, cepDaSe], [200, achado]);
    const { usuario } = abrirCheckout();
    await ateOBotao(usuario);
    await usuario.click(botao('Usar minha localização'));
    await screen.findByText('Não achamos o endereço deste ponto. Digite o endereço.');
    await preencherEndereco(usuario);
    expect(screen.getByTestId('pino')).toHaveTextContent(`${aparelho.latitude}`);
    await localizar(usuario);
    await waitFor(() => expect(screen.getByTestId('pino')).toHaveTextContent(`${pontoLojaDeTeste.latitude}`));
  });
});

describe('checkout no modo raio: finalizar (RF05, seção 5.6, p19, p23)', () => {
  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho();
  });

  const botaoFinalizar = () => botao('Finalizar pedido');

  it('o pedido leva o endereço em texto, o pino confirmado e a taxa esperada', async () => {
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

  it('campos obrigatórios faltando: "Continuar" mostra o que falta e não conclui', async () => {
    simularRespostasApi([200, cepDaSe], [200, achado], [200, atendido(700)], [200, atendido(700)]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.type(screen.getByLabelText('CEP'), '01001000');
    await screen.findByDisplayValue('Praça da Sé');
    await usuario.type(screen.getByLabelText('Número'), '10');
    await localizar(usuario);
    await confirmarLocal(usuario);
    await screen.findByText('Local confirmado.');
    await usuario.clear(screen.getByLabelText('Rua'));
    await confirmarLocal(usuario);
    await screen.findByText('Local confirmado.');
    await usuario.click(botao('Continuar'));

    expect(screen.getByText('Informe a rua.')).toBeVisible();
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
    await ateOLocalConfirmado(usuario);
    await usuario.click(botao('Continuar'));

    expect(screen.getByText('Praça da Sé, 10')).toBeVisible();
    await usuario.click(botao('Alterar a entrega'));
    expect(screen.getByText('Local confirmado.')).toBeVisible();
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

  it('enquanto localiza o endereço, o botão mostra o giro e o texto; depois volta ao normal', async () => {
    const responder = simularRespostaAdiada();
    guardarCliente([{ cep: '01001000', logradouro: 'Praça da Sé', numero: '10', complemento: null, pontoReferencia: null, bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' }]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.click(screen.getByRole('radio', { name: /Praça da Sé/u }));

    expect(girando(botao('Localizando…'))).toBe(true);
    expect(botao('Localizando…')).toBeDisabled();
    await act(async () => responder(achado));
    expect(girando(botao('Localizar no mapa'))).toBe(false);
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
      new Response(JSON.stringify(achado), { status: 200 }),
      new Promise<Response>((resolver) => {
        liberar = resolver;
      }),
    ];
    vi.stubGlobal('fetch', vi.fn(async () => respostas.shift()));
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await preencherEndereco(usuario);
    await localizar(usuario);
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
    await identificar(usuario);
    await escolherDelivery(usuario);
    await preencherEndereco(usuario);
    await localizar(usuario);
    await confirmarLocal(usuario);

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
    expect(botao('Localizar no mapa')).toBeDisabled();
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

  it('reutilizado, abre o pino no ponto guardado e recalcula a taxa antes de mostrar o resumo', async () => {
    const fetchSimulado = simularRespostasApi([200, atendido(1100)]);
    guardarCliente([lembradoComPonto]);
    const { usuario } = abrirCheckout();
    await identificar(usuario);
    await escolherDelivery(usuario);
    await usuario.click(screen.getByRole('radio', { name: /Praça da Sé/u }));

    expect(await screen.findByText('Taxa de entrega: R$ 11,00')).toBeVisible();
    expect(screen.getByTestId('pino')).toHaveTextContent(`${pontoLojaDeTeste.latitude},${pontoLojaDeTeste.longitude}`);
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

  it('lembrado sem ponto (de loja no modo bairro) abre como endereço novo: localiza e pede o pino', async () => {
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
    await screen.findByText('Local confirmado.');
    await usuario.click(screen.getByRole('radio', { name: 'Outro endereço' }));

    expect(screen.getByLabelText('Rua')).toHaveValue('');
    expect(screen.queryByTestId('pino')).toBeNull();
    expect(screen.queryByText('Local confirmado.')).toBeNull();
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

    expect(screen.queryByText('Local confirmado.')).toBeNull();
    expect(taxaDoResumo()).toHaveTextContent('A calcular');
  });
});

describe('checkout: troca do modo de entrega com a tela aberta, do bairro para o raio (S6-14)', () => {
  beforeEach(() => {
    configurarBaseApi();
    guardarCarrinho();
  });

  it('o texto digitado no bairro segue para o raio, o Delivery fica disponível e a taxa se refaz pelo pino', async () => {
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
