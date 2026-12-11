import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ConfiguracaoPixPlataforma } from '@/contratos';
import { CascaAdmin } from '@/componentes/admin/casca-admin';
import { TelaPix } from '@/componentes/admin/pix/tela-pix';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { chamadaFeita, configurarBaseApi, type RespostaSimulada, simularRespostasApi } from '../../apoio/api';
import { respostaErro, sessaoSuperAdmin } from '../../apoio/autenticacao';
import { pixPlataformaDesligado, pixPlataformaLigado, pixPlataformaPagBank } from '../../apoio/pagamentos';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);

/* PIX da plataforma em /admin/pix (seção 1.1, E6-11 (a)). */

async function abrirTela(atual: ConfiguracaoPixPlataforma, ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoSuperAdmin], [200, atual], ...depois);
  render(
    <ProvedorSessao>
      <CascaAdmin>
        <TelaPix />
      </CascaAdmin>
    </ProvedorSessao>,
  );
  await screen.findByRole('checkbox', { name: 'PIX na plataforma' });
  return fetchSimulado;
}

const interruptor = () => screen.getByRole('checkbox', { name: 'PIX na plataforma' });
const salvar = () => screen.getByRole('button', { name: 'Salvar' });
const TEXTO_CONFIRMACAO =
  'Ele sai do checkout de todas as lojas na hora. As conexões das lojas ficam guardadas, e os pedidos PIX já feitos seguem até pagar ou expirar.';

function envio(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) {
  const { url, opcoes } = chamadaFeita(fetchSimulado, indice);
  return { caminho: new URL(url).pathname, metodo: opcoes.method, corpo: JSON.parse(String(opcoes.body)) as unknown };
}

describe('TelaPix: definição atual', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('ligado: marca o interruptor e mostra o provedor pelo nome', async () => {
    await abrirTela(pixPlataformaLigado);

    expect(interruptor()).toBeChecked();
    expect(screen.getByRole('combobox', { name: 'Provedor' })).toHaveDisplayValue('Mercado Pago');
    expect(screen.getByRole('heading', { name: 'PIX', level: 1 })).toBeInTheDocument();
  });

  it('desligado: o interruptor vem desmarcado', async () => {
    await abrirTela(pixPlataformaDesligado);

    expect(interruptor()).not.toBeChecked();
  });

  it('não oferece Dinheiro nem Cartão na Entrega como opção (E3-3 (a))', async () => {
    await abrirTela(pixPlataformaLigado);

    expect(screen.queryByText(/Dinheiro|Cartão/u)).toBeNull();
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
  });

  it('falha ao carregar: mostra o aviso com Tentar de novo', async () => {
    simularRespostasApi(
      [200, sessaoSuperAdmin],
      [500, respostaErro('ERRO_INTERNO', 'Algo deu errado.')],
      [200, pixPlataformaLigado],
    );
    render(
      <ProvedorSessao>
        <CascaAdmin>
          <TelaPix />
        </CascaAdmin>
      </ProvedorSessao>,
    );

    expect(await screen.findByText('Algo deu errado.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('checkbox', { name: 'PIX na plataforma' })).toBeChecked();
  });
});

describe('TelaPix: salvar', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('salva ligado e provedor juntos e anuncia', async () => {
    const fetchSimulado = await abrirTela(pixPlataformaLigado, [200, pixPlataformaLigado]);

    await userEvent.click(salvar());

    expect(await screen.findByText('PIX da plataforma salvo.')).toBeInTheDocument();
    expect(envio(fetchSimulado, 2)).toEqual({
      caminho: '/api/admin/configuracao-pix',
      metodo: 'PUT',
      corpo: { ativo: true, provedor: 'mercado_pago' },
    });
  });

  it('ligar de novo salva direto, sem confirmação', async () => {
    const fetchSimulado = await abrirTela(pixPlataformaDesligado, [200, pixPlataformaLigado]);

    await userEvent.click(interruptor());
    await userEvent.click(salvar());

    expect(await screen.findByText('PIX da plataforma salvo.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(envio(fetchSimulado, 2).corpo).toEqual({ ativo: true, provedor: 'mercado_pago' });
  });

  it('já desligado e salvando desligado: sem confirmação', async () => {
    const fetchSimulado = await abrirTela(pixPlataformaDesligado, [200, pixPlataformaDesligado]);

    await userEvent.click(salvar());

    expect(await screen.findByText('PIX da plataforma salvo.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(envio(fetchSimulado, 2).corpo).toEqual({ ativo: false, provedor: 'mercado_pago' });
  });

  it('mostra a mensagem da API e deixa tentar de novo', async () => {
    await abrirTela(pixPlataformaLigado, [403, respostaErro('ACESSO_NEGADO', 'Acesso negado.')], [200, pixPlataformaLigado]);

    await userEvent.click(salvar());

    expect(await screen.findByRole('alert')).toHaveTextContent('Acesso negado.');
    expect(salvar()).toBeEnabled();
    await userEvent.click(salvar());
    expect(await screen.findByText('PIX da plataforma salvo.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('durante o envio trava o botão e o toque duplo faz uma chamada só', async () => {
    const fetchSimulado = await abrirTela(pixPlataformaLigado);
    fetchSimulado.mockReturnValueOnce(new Promise<Response>(() => undefined));

    await userEvent.dblClick(salvar());

    expect(screen.getByRole('button', { name: 'Salvando…' })).toBeDisabled();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });
});

describe('TelaPix: desligar', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  async function pedirParaDesligar(...depois: RespostaSimulada[]) {
    const fetchSimulado = await abrirTela(pixPlataformaLigado, ...depois);
    await userEvent.click(interruptor());
    await userEvent.click(salvar());
    return fetchSimulado;
  }

  it('pede confirmação dizendo o que muda, sem chamar a API', async () => {
    const fetchSimulado = await pedirParaDesligar();

    const dialogo = screen.getByRole('dialog', { name: 'Desligar o PIX?' });
    expect(within(dialogo).getByText(TEXTO_CONFIRMACAO)).toBeInTheDocument();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('Voltar fecha a confirmação e não salva', async () => {
    const fetchSimulado = await pedirParaDesligar();

    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.querySelector('dialog')).toBeNull();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    expect(interruptor()).not.toBeChecked();
  });

  it('confirmar salva desligado e fecha a confirmação', async () => {
    const fetchSimulado = await pedirParaDesligar([200, pixPlataformaDesligado]);

    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Desligar o PIX' }));

    expect(await screen.findByText('PIX da plataforma salvo.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(envio(fetchSimulado, 2).corpo).toEqual({ ativo: false, provedor: 'mercado_pago' });
  });

  it('depois de desligar, salvar de novo não pede confirmação', async () => {
    await pedirParaDesligar([200, pixPlataformaDesligado], [200, pixPlataformaDesligado]);
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Desligar o PIX' }));
    await screen.findByText('PIX da plataforma salvo.');

    await userEvent.click(salvar());

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('erro ao confirmar: fecha a confirmação, mostra a mensagem e mantém a definição anterior', async () => {
    await pedirParaDesligar([403, respostaErro('ACESSO_NEGADO', 'Acesso negado.')]);

    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Desligar o PIX' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Acesso negado.');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(salvar()).toBeEnabled();
  });
});

describe('TelaPix: trocar o provedor (S5-8)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  const provedor = () => screen.getByRole('combobox', { name: 'Provedor' });

  async function pedirParaTrocar(...depois: RespostaSimulada[]) {
    const fetchSimulado = await abrirTela(pixPlataformaLigado, ...depois);
    await userEvent.selectOptions(provedor(), 'PagBank');
    await userEvent.click(salvar());
    return fetchSimulado;
  }

  it('oferece Mercado Pago e PagBank', async () => {
    await abrirTela(pixPlataformaLigado);

    expect(within(provedor()).getAllByRole('option').map((o) => o.textContent)).toEqual(['Mercado Pago', 'PagBank']);
  });

  it('pede confirmação dizendo o que muda, sem chamar a API', async () => {
    const fetchSimulado = await pedirParaTrocar();

    const dialogo = screen.getByRole('dialog', { name: 'Trocar o provedor de PIX para o PagBank?' });
    expect(
      within(dialogo).getByText(
        'As lojas conectadas ao Mercado Pago ficam sem PIX no checkout até conectar a conta no PagBank. Os pedidos PIX já feitos seguem pelo Mercado Pago.',
      ),
    ).toBeInTheDocument();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('Cancelar fecha a confirmação e não salva', async () => {
    const fetchSimulado = await pedirParaTrocar();

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('Trocar provedor salva o provedor novo e fecha a confirmação', async () => {
    const fetchSimulado = await pedirParaTrocar([200, pixPlataformaPagBank]);

    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Trocar provedor' }));

    expect(await screen.findByText('PIX da plataforma salvo.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(envio(fetchSimulado, 2).corpo).toEqual({ ativo: true, provedor: 'pagbank' });
  });

  it('trocar de volta para o Mercado Pago cita os dois nomes ao contrário', async () => {
    await abrirTela(pixPlataformaPagBank);
    await userEvent.selectOptions(provedor(), 'Mercado Pago');
    await userEvent.click(salvar());

    expect(screen.getByRole('dialog', { name: 'Trocar o provedor de PIX para o Mercado Pago?' })).toBeInTheDocument();
  });

  it('salvar o mesmo provedor não pede confirmação', async () => {
    await abrirTela(pixPlataformaPagBank, [200, pixPlataformaPagBank]);

    await userEvent.click(salvar());

    expect(await screen.findByText('PIX da plataforma salvo.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('ligando de novo e trocando o provedor ao mesmo tempo, pede a troca', async () => {
    await abrirTela({ ativo: false, provedor: 'mercado_pago' });
    await userEvent.click(interruptor());
    await userEvent.selectOptions(provedor(), 'PagBank');
    await userEvent.click(salvar());

    expect(screen.getByRole('dialog', { name: 'Trocar o provedor de PIX para o PagBank?' })).toBeInTheDocument();
  });

  it('desligar e trocar o provedor ao mesmo tempo: só a confirmação de desligar', async () => {
    await abrirTela(pixPlataformaLigado);
    await userEvent.click(interruptor());
    await userEvent.selectOptions(provedor(), 'PagBank');
    await userEvent.click(salvar());

    expect(screen.getByRole('dialog', { name: 'Desligar o PIX?' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /Trocar/u })).toBeNull();
  });
});
