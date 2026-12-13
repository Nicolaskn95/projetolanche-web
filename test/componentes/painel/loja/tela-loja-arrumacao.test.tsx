import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { LojaPainel } from '@/contratos';

import { configurarBaseApi } from '../../../apoio/api';
import { lojaPreenchida, lojaRecemCriada } from '../../../apoio/lojas';
import { aba, abrirAba, abrirTelaLoja } from '../../../apoio/tela-loja';

const estado = vi.hoisted(() => ({ somenteLeitura: false }));
vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);
vi.mock('@/componentes/painel/situacao-loja', async (importarOriginal) => ({
  ...(await importarOriginal<typeof import('@/componentes/painel/situacao-loja')>()),
  useSomenteLeitura: () => estado.somenteLeitura,
}));

/* Aba Loja reorganizada (R4-1) e atalho para o endereço (R4-2). */

beforeEach(() => {
  configurarBaseApi();
  estado.somenteLeitura = false;
});

const abrirTela = (loja: LojaPainel) => abrirTelaLoja('Funcionamento', loja);

const link = () => screen.getByRole('link', { name: 'Ir para o endereço' });

describe('TelaLoja: ordem e títulos', () => {
  it('em cima, o aviso e a Pausa; embaixo, os cartões da aba aberta', async () => {
    await abrirTela(lojaRecemCriada);
    const titulos = () => screen.getAllByRole('heading', { level: 2 }).map((titulo) => titulo.textContent);

    expect(titulos()).toEqual(['Falta o endereço da loja', 'Pedidos liberados', 'Horário de funcionamento']);
    await abrirAba('Endereço');
    expect(titulos()).toEqual(['Falta o endereço da loja', 'Pedidos liberados', 'Endereço']);
    await abrirAba('Pedidos');
    expect(titulos()).toEqual(['Falta o endereço da loja', 'Pedidos liberados', 'Regras de pedido', 'Aceite do pedido']);
    await abrirAba('Dados da loja');
    expect(titulos()).toEqual(['Falta o endereço da loja', 'Pedidos liberados', 'Contato']);
  });

  it('sem o aviso, o topo é a Pausa, e nenhum cartão tem botão de salvar próprio', async () => {
    await abrirTela(lojaPreenchida);

    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent('Pedidos liberados');
    expect(screen.queryByRole('button', { name: /Salvar/u })).toBeNull();
  });
});

describe('TelaLoja: horário compacto', () => {
  it('os rótulos Abre e Fecha só existem para o leitor de tela', async () => {
    await abrirTela(lojaPreenchida);
    const sexta = screen.getByRole('group', { name: 'Sexta' });

    const abre = within(sexta).getAllByLabelText('Abre')[0];
    expect(abre).toHaveValue('11:00');
    expect(document.querySelector(`label[for="${abre.id}"]`)).toHaveClass('sr-only');
  });

  it('o botão de adicionar tem nome acessível por dia e alvo de 44 px', async () => {
    await abrirTela(lojaPreenchida);

    const adicionar = within(screen.getByRole('group', { name: 'Sábado' })).getByRole('button', { name: 'Adicionar faixa no sábado' });
    expect(adicionar).toHaveClass('size-11');
  });
});

describe('TelaLoja: atalho para o endereço (R4-2)', () => {
  it('o clique abre a aba do endereço e põe o foco no CEP', async () => {
    await abrirTela(lojaRecemCriada);
    await abrirAba('Dados da loja');
    expect(link()).toHaveAttribute('href', '#contato-e-endereco');

    await userEvent.click(link());

    expect(aba('Endereço')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByLabelText('CEP')).toHaveFocus();
    expect(document.getElementById('contato-e-endereco')).toBe(screen.getByRole('region', { name: 'Endereço' }));
  });

  it('com a loja bloqueada (somente leitura) as abas abrem e os campos ficam desabilitados', async () => {
    estado.somenteLeitura = true;
    await abrirTela(lojaRecemCriada);
    await abrirAba('Dados da loja');
    expect(screen.getByLabelText('Nome da loja')).toBeDisabled();

    await userEvent.click(link());

    expect(screen.getByLabelText('CEP')).toBeDisabled();
    expect(screen.getAllByRole('note')).toHaveLength(1);
  });

  it('a loja com endereço não tem o link', async () => {
    await abrirTela(lojaPreenchida);

    expect(screen.queryByRole('link', { name: 'Ir para o endereço' })).toBeNull();
  });
});
