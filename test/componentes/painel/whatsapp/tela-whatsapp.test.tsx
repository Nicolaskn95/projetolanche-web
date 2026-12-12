import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AVISO_RISCO_WHATSAPP, type ConexaoWhatsapp } from '@/contratos';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaWhatsapp } from '@/componentes/painel/whatsapp/tela-whatsapp';
import { formatarNumeroWhatsapp } from '@/utilitarios/formatar-contato';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { chamadaFeita, configurarBaseApi, type RespostaSimulada, simularRespostasApi } from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { socketsCriados, ultimoSocket } from '../../../apoio/tempo-real';
import {
  cargaWhatsapp,
  CODIGO_QR,
  CODIGO_QR_NOVO,
  whatsappCaido,
  whatsappConectado,
  whatsappConectando,
  whatsappDesconectado,
} from '../../../apoio/whatsapp';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Conexão do WhatsApp em /painel/whatsapp (RF30, RNF04), com o emissor falso, sem rede. */

async function abrirTela(conexao: ConexaoWhatsapp, ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, conexao], ...depois);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaWhatsapp />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('region', { name: 'Conexão do WhatsApp' });
  await vi.waitFor(() => ultimoSocket());
  return fetchSimulado;
}

const botaoGerar = () => screen.getByRole('button', { name: 'Gerar QR Code' });
const ACEITE = 'Li e entendi que o número pode ser restringido ou bloqueado pelo WhatsApp.';
const caixaRisco = () => screen.getByRole('checkbox', { name: ACEITE });
async function pedirQrCode() {
  await userEvent.click(caixaRisco());
  await userEvent.click(botaoGerar());
}
const imagemQr = () => screen.queryByRole('img', { name: 'QR Code para conectar o WhatsApp da loja' });

describe('situação da conexão', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('conectado: mostra o número formatado e não oferece gerar QR Code', async () => {
    await abrirTela(whatsappConectado);

    expect(screen.getByRole('heading', { name: 'WhatsApp conectado: (11) 98765-4321' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Gerar QR Code' })).not.toBeInTheDocument();
    expect(screen.queryByText(AVISO_RISCO_WHATSAPP)).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Antes de conectar seu WhatsApp' })).not.toBeInTheDocument();
  });

  it('desconectado: explica que os pedidos seguem normais e mostra o aviso de risco acima do botão (RNF04)', async () => {
    await abrirTela(whatsappDesconectado);

    expect(screen.getByRole('heading', { name: 'WhatsApp não conectado' })).toBeInTheDocument();
    expect(
      screen.getByText(/Sem conexão, os pedidos funcionam normalmente e o cliente acompanha pela página do pedido\./),
    ).toBeInTheDocument();
    const aviso = screen.getByText(AVISO_RISCO_WHATSAPP);
    expect(aviso.compareDocumentPosition(botaoGerar()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(imagemQr()).not.toBeInTheDocument();
  });

  it('antes de conectar, diz que o risco existe mesmo com uso correto e como reduzi-lo (RNF04)', async () => {
    await abrirTela(whatsappDesconectado);

    expect(screen.getByRole('heading', { name: 'Antes de conectar seu WhatsApp' })).toBeInTheDocument();
    expect(AVISO_RISCO_WHATSAPP).toContain('não é a API oficial');
    expect(AVISO_RISCO_WHATSAPP).toContain('mesmo com uso correto');
    const cartao = screen.getByRole('region', { name: 'Conexão do WhatsApp' });
    expect(within(cartao).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Evite chip recém-criado: use um número com histórico de conversas reais e perfil comercial preenchido (foto, nome e endereço).',
      'Não faça disparos em massa: o PagMenu envia só mensagens de pedidos. Evite usar o mesmo número para promoções a quem não falou com a loja.',
      'Use o WhatsApp no celular com frequência: depois de cerca de 14 dias sem uso, o WhatsApp desconecta o sistema e os avisos param.',
    ]);
  });

  it('conectando sem QR Code na tela: dá a instrução de leitura e deixa gerar um novo', async () => {
    await abrirTela(whatsappConectando);

    expect(screen.getByRole('heading', { name: 'Conectando o WhatsApp' })).toBeInTheDocument();
    expect(
      screen.getByText('Abra o WhatsApp no celular da loja, toque em Aparelhos conectados e leia o código.'),
    ).toBeInTheDocument();
    await userEvent.click(caixaRisco());
    expect(botaoGerar()).toBeEnabled();
  });

  it('com caiuEm: não repete o aviso da queda (a faixa global avisa) e deixa gerar outro QR Code', async () => {
    await abrirTela(whatsappCaido);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await userEvent.click(caixaRisco());
    expect(botaoGerar()).toBeEnabled();
  });

  it('falha ao abrir: mostra o aviso e tenta de novo', async () => {
    simularRespostasApi([200, sessaoLojista], [503, respostaErro('WHATSAPP_INDISPONIVEL', 'Indisponível.')], [200, whatsappConectado]);
    render(
      <ProvedorSessao>
        <CascaPainel>
          <TelaWhatsapp />
        </CascaPainel>
      </ProvedorSessao>,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('heading', { name: /WhatsApp conectado/ })).toBeInTheDocument();
  });
});

describe('confirmação do risco (RNF04, E4-2 (b))', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it.each([
    ['desconectado', whatsappDesconectado],
    ['conectando', whatsappConectando],
  ])('%s: o botão fica desabilitado até marcar a caixa, que começa desmarcada', async (_nome, conexao) => {
    await abrirTela(conexao);

    expect(caixaRisco()).not.toBeChecked();
    expect(botaoGerar()).toBeDisabled();

    await userEvent.click(caixaRisco());
    expect(botaoGerar()).toBeEnabled();

    await userEvent.click(caixaRisco());
    expect(botaoGerar()).toBeDisabled();
  });

  it('o rótulo da caixa fica junto do aviso e marcar não grava nada no aparelho', async () => {
    await abrirTela(whatsappDesconectado);

    await userEvent.click(screen.getByText(ACEITE));

    expect(caixaRisco()).toBeChecked();
    expect(JSON.stringify({ ...localStorage })).toBe('{}');
  });

  it('o pedido sai sem corpo e pelo teclado (Espaço marca, Enter gera)', async () => {
    const fetchSimulado = await abrirTela(whatsappDesconectado, [200, { conexao: whatsappConectando, codigoQr: CODIGO_QR }]);

    caixaRisco().focus();
    await userEvent.keyboard(' ');
    botaoGerar().focus();
    await userEvent.keyboard('{Enter}');

    await screen.findByRole('img', { name: 'QR Code para conectar o WhatsApp da loja' });
    expect(chamadaFeita(fetchSimulado, 2).opcoes.body).toBeUndefined();
  });
});

describe('gerar QR Code', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra o QR Code de codigoQr e o segue em conectando', async () => {
    const fetchSimulado = await abrirTela(whatsappDesconectado, [200, { conexao: whatsappConectando, codigoQr: CODIGO_QR }]);

    await pedirQrCode();

    expect(await screen.findByRole('img', { name: 'QR Code para conectar o WhatsApp da loja' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Conectando o WhatsApp' })).toBeInTheDocument();
    const chamada = chamadaFeita(fetchSimulado, 2);
    expect(new URL(chamada.url).pathname).toBe('/api/painel/whatsapp/conexao');
    expect(chamada.opcoes.method).toBe('POST');
  });

  it('sem codigoQr: "Gerando o QR Code..." até o evento trazer o código', async () => {
    await abrirTela(whatsappDesconectado, [200, { conexao: whatsappConectando, codigoQr: null }]);

    await pedirQrCode();
    expect(await screen.findByText('Gerando o QR Code...')).toBeInTheDocument();
    expect(imagemQr()).not.toBeInTheDocument();

    ultimoSocket().simularEvento('whatsapp:atualizado', cargaWhatsapp(whatsappConectando, CODIGO_QR));

    expect(await screen.findByRole('img', { name: 'QR Code para conectar o WhatsApp da loja' })).toBeInTheDocument();
    expect(screen.queryByText('Gerando o QR Code...')).not.toBeInTheDocument();
  });

  it('WHATSAPP_INDISPONIVEL: mostra a mensagem e "Tentar de novo", que repete o pedido', async () => {
    const fetchSimulado = await abrirTela(
      whatsappDesconectado,
      [503, respostaErro('WHATSAPP_INDISPONIVEL', 'O WhatsApp não respondeu.')],
      [200, { conexao: whatsappConectando, codigoQr: CODIGO_QR }],
    );

    await pedirQrCode();
    expect(await screen.findByRole('alert')).toHaveTextContent('O WhatsApp não respondeu.');

    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('img', { name: 'QR Code para conectar o WhatsApp da loja' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(fetchSimulado).toHaveBeenCalledTimes(4);
  });

  it('já conectado na resposta: mostra a situação conectada, sem QR Code', async () => {
    await abrirTela(whatsappDesconectado, [200, { conexao: whatsappConectado, codigoQr: null }]);

    await pedirQrCode();

    expect(await screen.findByRole('heading', { name: /WhatsApp conectado/ })).toBeInTheDocument();
    expect(imagemQr()).not.toBeInTheDocument();
    expect(screen.queryByText('Gerando o QR Code...')).not.toBeInTheDocument();
  });

  it('não guarda o QR Code no localStorage nem o escreve no console (RNF08)', async () => {
    const consoles = [vi.spyOn(console, 'log'), vi.spyOn(console, 'warn'), vi.spyOn(console, 'error')];
    await abrirTela(whatsappDesconectado, [200, { conexao: whatsappConectando, codigoQr: CODIGO_QR }]);

    await pedirQrCode();
    await screen.findByRole('img', { name: 'QR Code para conectar o WhatsApp da loja' });

    expect(JSON.stringify({ ...localStorage })).not.toContain(CODIGO_QR);
    expect(JSON.stringify(consoles.flatMap((espiao) => espiao.mock.calls))).not.toContain(CODIGO_QR);
  });
});

describe('tempo real', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  async function comQrCodeNaTela() {
    const fetchSimulado = await abrirTela(whatsappDesconectado, [200, { conexao: whatsappConectando, codigoQr: CODIGO_QR }]);
    await pedirQrCode();
    const imagem = await screen.findByRole('img', { name: 'QR Code para conectar o WhatsApp da loja' });
    await waitFor(() => expect(imagem).toHaveAttribute('src', expect.stringContaining('data:image/svg')));
    return { fetchSimulado, src: imagem.getAttribute('src') };
  }

  it('abre o canal /painel com o token da sessão, sem tenantId (RNF08)', async () => {
    await abrirTela(whatsappDesconectado);

    expect(ultimoSocket().url).toMatch(/\/painel$/);
    expect(ultimoSocket().lerAuth()).toEqual({ tokenAcesso: sessaoLojista.tokenAcesso });
    expect(ultimoSocket().pedidosDeConexao).toBe(1);
  });

  it('evento com novo codigoQr troca a imagem', async () => {
    const { src } = await comQrCodeNaTela();

    ultimoSocket().simularEvento('whatsapp:atualizado', cargaWhatsapp(whatsappConectando, CODIGO_QR_NOVO));

    await waitFor(() => expect(imagemQr()?.getAttribute('src')).not.toBe(src));
    expect(imagemQr()).toHaveAttribute('src', expect.stringContaining('data:image/svg'));
  });

  it('evento conectado tira o QR Code e mostra o número', async () => {
    await comQrCodeNaTela();

    ultimoSocket().simularEvento('whatsapp:atualizado', cargaWhatsapp(whatsappConectado, null));

    expect(await screen.findByRole('heading', { name: 'WhatsApp conectado: (11) 98765-4321' })).toBeInTheDocument();
    expect(imagemQr()).not.toBeInTheDocument();
  });

  it('evento desconectado sem codigoQr depois de um QR Code: "O QR Code venceu. Gere outro."', async () => {
    await comQrCodeNaTela();

    ultimoSocket().simularEvento('whatsapp:atualizado', cargaWhatsapp(whatsappDesconectado, null));

    expect(await screen.findByText('O QR Code venceu. Gere outro.')).toBeInTheDocument();
    expect(imagemQr()).not.toBeInTheDocument();
    expect(botaoGerar()).toBeEnabled();
  });

  it('evento desconectado sem QR Code na tela não diz que venceu', async () => {
    await abrirTela(whatsappConectado);

    ultimoSocket().simularEvento('whatsapp:atualizado', cargaWhatsapp(whatsappCaido, null));

    expect(await screen.findByRole('heading', { name: 'WhatsApp não conectado' })).toBeInTheDocument();
    expect(screen.queryByText('O QR Code venceu. Gere outro.')).not.toBeInTheDocument();
  });

  it('carga fora do contrato é descartada e a tela relê pela rota', async () => {
    const fetchSimulado = await abrirTela(whatsappDesconectado, [200, whatsappConectado]);

    ultimoSocket().simularEvento('whatsapp:atualizado', { conexao: { situacao: 'quebrado' } });

    expect(await screen.findByRole('heading', { name: /WhatsApp conectado/ })).toBeInTheDocument();
    expect(new URL(chamadaFeita(fetchSimulado, 2).url).pathname).toBe('/api/painel/whatsapp');
  });

  it('a cada connect relê a situação pela rota', async () => {
    const fetchSimulado = await abrirTela(whatsappDesconectado, [200, whatsappConectado]);

    ultimoSocket().simularConexao();

    expect(await screen.findByRole('heading', { name: /WhatsApp conectado/ })).toBeInTheDocument();
    expect(new URL(chamadaFeita(fetchSimulado, 2).url).pathname).toBe('/api/painel/whatsapp');
    expect(socketsCriados.length).toBeGreaterThan(0);
  });
});

describe('formatarNumeroWhatsapp', () => {
  it.each([
    ['5511987654321', '(11) 98765-4321'],
    ['551134567890', '(11) 3456-7890'],
    ['11987654321', '(11) 98765-4321'],
  ])('%s vira %s', (numero, esperado) => {
    expect(formatarNumeroWhatsapp(numero)).toBe(esperado);
  });
});
