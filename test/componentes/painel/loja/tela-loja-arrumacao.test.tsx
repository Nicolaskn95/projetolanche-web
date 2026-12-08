import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { LojaPainel } from '@/contratos';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaLoja } from '@/componentes/painel/loja/tela-loja';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { configurarBaseApi, simularRespostasApi } from '../../../apoio/api';
import { sessaoLojista } from '../../../apoio/autenticacao';
import { lojaPreenchida, lojaRecemCriada } from '../../../apoio/lojas';

const estado = vi.hoisted(() => ({ somenteLeitura: false, reduzirMovimento: false }));
vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);
vi.mock('@/componentes/painel/situacao-loja', async (importarOriginal) => ({
  ...(await importarOriginal<typeof import('@/componentes/painel/situacao-loja')>()),
  useSomenteLeitura: () => estado.somenteLeitura,
}));

/* Aba Loja reorganizada (R4-1) e atalho para o endereço (R4-2). */

const rolagem = vi.fn();

beforeEach(() => {
  configurarBaseApi();
  estado.somenteLeitura = false;
  estado.reduzirMovimento = false;
  rolagem.mockReset();
  Element.prototype.scrollIntoView = rolagem;
  window.matchMedia = ((consulta: string) => ({
    matches: estado.reduzirMovimento && consulta.includes('prefers-reduced-motion'),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
});

async function abrirTela(loja: LojaPainel) {
  simularRespostasApi([200, sessaoLojista], [200, loja]);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaLoja />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('form', { name: 'Contato e endereço' });
}

const link = () => screen.getByRole('link', { name: 'Ir para Contato e endereço' });

describe('TelaLoja: ordem e títulos', () => {
  it('a ordem do DOM é aviso, Pausa, grupo Pedidos (Regras, Aceite) e grupo Funcionamento e endereço (Horário, Contato)', async () => {
    await abrirTela(lojaRecemCriada);

    const titulos = screen.getAllByRole('heading', { level: 2 }).map((titulo) => titulo.textContent);
    expect(titulos).toEqual(['Falta o endereço da loja', 'Pedidos liberados', 'Pedidos', 'Funcionamento e endereço']);
    const nomes = screen.getAllByRole('heading', { level: 3 }).map((titulo) => titulo.textContent);
    expect(nomes).toEqual(['Regras de pedido', 'Aceite do pedido', 'Horário de funcionamento', 'Contato e endereço']);
  });

  it('sem o aviso, o topo é a Pausa', async () => {
    await abrirTela(lojaPreenchida);

    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent('Pedidos liberados');
  });

  it('o prazo e os alertas ficam no mesmo cartão, com um botão só', async () => {
    await abrirTela(lojaPreenchida);

    const aceite = screen.getByRole('form', { name: 'Aceite do pedido' });
    expect(within(aceite).getAllByRole('button')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /Salvar (prazo|alertas)/u })).toBeNull();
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
  it('o link aponta para o cartão, para funcionar sem JavaScript', async () => {
    await abrirTela(lojaRecemCriada);

    expect(link()).toHaveAttribute('href', '#contato-e-endereco');
    expect(document.getElementById('contato-e-endereco')).toBe(screen.getByRole('form', { name: 'Contato e endereço' }));
  });

  it('o clique rola suave até o cartão e põe o foco no primeiro campo', async () => {
    await abrirTela(lojaRecemCriada);

    await userEvent.click(link());

    expect(rolagem).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(within(screen.getByRole('form', { name: 'Contato e endereço' })).getByLabelText('Nome da loja')).toHaveFocus();
  });

  it('com prefers-reduced-motion a rolagem é instantânea', async () => {
    estado.reduzirMovimento = true;
    await abrirTela(lojaRecemCriada);

    await userEvent.click(link());

    expect(rolagem).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
  });

  it('com a loja bloqueada (somente leitura) o foco vai para o título do cartão', async () => {
    estado.somenteLeitura = true;
    await abrirTela(lojaRecemCriada);

    // O link fica dentro do `fieldset` desabilitado e não é um controle de formulário: o clique vale (o userEvent o bloquearia).
    fireEvent.click(link());

    const titulo = screen.getByRole('heading', { name: 'Contato e endereço' });
    expect(titulo).toHaveFocus();
    // Focável por código, fora da ordem do Tab; os outros títulos não são focáveis.
    expect(titulo).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('heading', { name: 'Aceite do pedido' })).not.toHaveAttribute('tabindex');
  });

  it('o foco não rola a tela de novo, para não cortar a rolagem suave', async () => {
    const foco = vi.spyOn(HTMLElement.prototype, 'focus');
    await abrirTela(lojaRecemCriada);

    await userEvent.click(link());

    expect(foco).toHaveBeenCalledWith({ preventScroll: true });
    foco.mockRestore();
  });

  it('a loja com endereço não tem o link', async () => {
    await abrirTela(lojaPreenchida);

    expect(screen.queryByRole('link', { name: 'Ir para Contato e endereço' })).toBeNull();
  });
});
