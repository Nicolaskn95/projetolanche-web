import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import QRCode from 'qrcode';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TelaAcompanhamento } from '@/componentes/acompanhamento/tela-acompanhamento';
import type { PedidoPublico } from '@/contratos';

import { configurarBaseApi, simularRespostasApi } from '../../apoio/api';
import { respostaErro } from '../../apoio/autenticacao';
import { cardapioLancheDoZe } from '../../apoio/cardapio-publico';
import { pedidoCriado } from '../../apoio/pedidos';
import { ultimoSocket } from '../../apoio/tempo-real';

/* Acompanhamento com PIX (F23, RF06, RF10, RF17, RF19, seção 5.4), sem rede e com relógio injetado. */

const loja = cardapioLancheDoZe.loja;
const COPIA_E_COLA = '00020126580014br.gov.bcb.pix0136codigo-de-teste-123456789520400005303986540510.005802BR6304ABCD';
const EXPIRA_EM = '2026-11-21T20:15:00.000Z';
const INSTANTE_BASE = Date.parse('2026-11-21T20:00:00.000Z');

const pedidoAguardando: PedidoPublico = {
  ...pedidoCriado,
  status: 'aguardando_pagamento',
  pix: { copiaECola: COPIA_E_COLA, expiraEm: EXPIRA_EM },
};
const pedidoPago: PedidoPublico = { ...pedidoCriado, status: 'novo', pix: null };
const pedidoExpirado: PedidoPublico = {
  ...pedidoCriado,
  status: 'cancelado',
  pix: null,
  podeCancelar: false,
  motivoCancelamento: 'O pagamento PIX não foi confirmado em 15 minutos.',
};

let instante = INSTANTE_BASE;
const agora = () => instante;

function mostrar(pedido: PedidoPublico = pedidoAguardando) {
  return render(<TelaAcompanhamento loja={loja} pedidoInicial={pedido} agora={agora} />);
}

describe('TelaAcompanhamento com PIX', () => {
  beforeEach(() => {
    instante = INSTANTE_BASE;
    configurarBaseApi();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('gera o QR Code do Copia e Cola no navegador e mostra o código (aceite do RF06)', async () => {
    const gerar = vi.spyOn(QRCode, 'toString');
    mostrar();

    expect(await screen.findByRole('img', { name: /QR Code/ })).toBeVisible();
    expect(gerar).toHaveBeenCalledWith(COPIA_E_COLA, expect.anything());
    expect(screen.getByRole('textbox', { name: 'Código PIX Copia e Cola' })).toHaveValue(COPIA_E_COLA);
  });

  it('Copiar manda o código para a área de transferência e avisa', async () => {
    const usuario = userEvent.setup();
    const escrever = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    mostrar();

    await usuario.click(screen.getByRole('button', { name: 'Copiar' }));

    expect(escrever).toHaveBeenCalledWith(COPIA_E_COLA);
    expect(await screen.findByText('Código copiado.')).toBeVisible();
  });

  it('sem permissão da área de transferência, seleciona o texto para copiar à mão', async () => {
    const usuario = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('negado'));
    mostrar();

    await usuario.click(screen.getByRole('button', { name: 'Copiar' }));

    const campo = screen.getByRole('textbox', { name: 'Código PIX Copia e Cola' }) as HTMLTextAreaElement;
    expect(await screen.findByText('Copie o código selecionado.')).toBeVisible();
    expect(campo).toHaveFocus();
    expect(campo.selectionStart).toBe(0);
    expect(campo.selectionEnd).toBe(COPIA_E_COLA.length);
  });

  it('conta o tempo até expiraEm com o relógio injetado e, ao zerar, avisa sem mudar o status (seção 5.4)', async () => {
    vi.useFakeTimers();
    mostrar();
    expect(screen.getByText('15:00')).toBeVisible();

    instante += 5 * 60_000;
    await act(() => vi.advanceTimersByTimeAsync(1_000));
    expect(screen.getByText('10:00')).toBeVisible();

    instante = Date.parse(EXPIRA_EM) + 1_000;
    await act(() => vi.advanceTimersByTimeAsync(1_000));
    expect(screen.getByText('O prazo para pagar terminou.')).toBeVisible();
    expect(screen.getByRole('heading', { level: 2, name: 'Aguardando Pagamento' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Cancelar pedido' })).toBeVisible();
  });

  it('mostra "O prazo para pagar terminou." já na primeira renderização quando expiraEm passou', () => {
    instante = Date.parse(EXPIRA_EM) + 60_000;
    mostrar();

    expect(screen.getByText('O prazo para pagar terminou.')).toBeVisible();
  });

  it('pedido:atualizado com novo troca o QR Code por "Pagamento confirmado" (RF10, RF17)', async () => {
    mostrar();

    ultimoSocket().simularEvento('pedido:atualizado', { pedido: pedidoPago });

    expect(await screen.findByText('Pagamento confirmado')).toBeVisible();
    expect(screen.queryByRole('img', { name: /QR Code/ })).toBeNull();
    expect(screen.queryByRole('textbox', { name: 'Código PIX Copia e Cola' })).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: 'Novo' })).toBeVisible();
  });

  it('pedido:atualizado com cancelado mostra o motivo, sem QR Code e sem "Pagamento confirmado"', async () => {
    mostrar();

    ultimoSocket().simularEvento('pedido:atualizado', { pedido: pedidoExpirado });

    expect(await screen.findByText(/não foi confirmado em 15 minutos/)).toBeVisible();
    expect(screen.getByRole('heading', { level: 2, name: 'Cancelado' })).toBeVisible();
    expect(screen.queryByRole('img', { name: /QR Code/ })).toBeNull();
    expect(screen.queryByText('Pagamento confirmado')).toBeNull();
  });

  it('se o QR Code não puder ser gerado, o código continua visível para copiar', async () => {
    vi.spyOn(QRCode, 'toString').mockRejectedValue(new Error('falhou'));
    mostrar();

    expect(await screen.findByRole('textbox', { name: 'Código PIX Copia e Cola' })).toHaveValue(COPIA_E_COLA);
    expect(screen.queryByRole('img', { name: /QR Code/ })).toBeNull();
  });

  it('pedido que ganha o PIX depois da primeira leitura também mostra "Pagamento confirmado" quando é pago', async () => {
    mostrar({ ...pedidoCriado, status: 'aguardando_pagamento', pix: null });

    ultimoSocket().simularEvento('pedido:atualizado', { pedido: pedidoAguardando });
    expect(await screen.findByRole('button', { name: 'Copiar' })).toBeVisible();
    ultimoSocket().simularEvento('pedido:atualizado', { pedido: pedidoPago });

    expect(await screen.findByText('Pagamento confirmado')).toBeVisible();
  });

  it('pedido que nunca teve PIX não mostra "Pagamento confirmado" ao virar novo', async () => {
    mostrar({ ...pedidoCriado, status: 'aguardando_pagamento', pix: null });

    ultimoSocket().simularEvento('pedido:atualizado', { pedido: pedidoPago });

    expect(await screen.findByRole('heading', { level: 2, name: 'Novo' })).toBeVisible();
    expect(screen.queryByText('Pagamento confirmado')).toBeNull();
  });

  it('pedido sem PIX nunca mostra o bloco do PIX', () => {
    mostrar(pedidoCriado);

    expect(screen.queryByText('Pagamento confirmado')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Copiar' })).toBeNull();
  });

  it('Cancelar pedido aparece em aguardando_pagamento; TRANSICAO_STATUS_INVALIDA relê o pedido e mostra a mensagem (RF19)', async () => {
    const usuario = userEvent.setup();
    simularRespostasApi(
      [409, respostaErro('TRANSICAO_STATUS_INVALIDA', 'O pedido já foi pago e não pode mais ser cancelado.')],
      [200, pedidoPago],
    );
    mostrar();

    await usuario.click(screen.getByRole('button', { name: 'Cancelar pedido' }));
    await usuario.click(screen.getByRole('button', { name: 'Sim, cancelar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('O pedido já foi pago e não pode mais ser cancelado.');
    expect(await screen.findByText('Pagamento confirmado')).toBeVisible();
  });
});
