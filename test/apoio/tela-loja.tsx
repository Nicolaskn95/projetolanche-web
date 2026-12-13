import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect } from 'vitest';

import type { LojaPainel } from '@/contratos';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaLoja } from '@/componentes/painel/loja/tela-loja';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { chamadaFeita, simularRespostasApi, type RespostaSimulada } from './api';
import { sessaoLojista } from './autenticacao';

/* Tela Loja nos testes: abre já na aba pedida, com a sessão renovada (chamada 0) e a loja dada (chamada 1). */

export type NomeAba = 'Dados da loja' | 'Pedidos' | 'Funcionamento' | 'Endereço';

export const aba = (nome: NomeAba) => screen.getByRole('tab', { name: new RegExp(`^${nome}`, 'u') });
export const abrirAba = (nome: NomeAba) => userEvent.click(aba(nome));

export async function abrirTelaLoja(nomeDaAba: NomeAba, loja: LojaPainel, ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, loja], ...depois);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaLoja />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('tablist', { name: 'Partes da loja' });
  await abrirAba(nomeDaAba);
  return fetchSimulado;
}

export const barra = () => screen.queryByRole('region', { name: 'Alterações não salvas' });
export const botaoSalvar = () => screen.getByRole('button', { name: 'Salvar alterações' });
export const salvarAlteracoes = () => userEvent.click(botaoSalvar());
export const esperarSalvo = () => waitFor(() => expect(screen.getByText('Alterações salvas.')).toBeVisible());

export async function trocarTexto(campo: HTMLElement, texto: string) {
  await userEvent.clear(campo);
  if (texto !== '') {
    await userEvent.type(campo, texto);
  }
}

export function envio(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) {
  const { url, opcoes } = chamadaFeita(fetchSimulado, indice);
  return { caminho: new URL(url).pathname.replace('/api/painel/loja', ''), metodo: opcoes.method, corpo: JSON.parse(String(opcoes.body)) as unknown };
}
