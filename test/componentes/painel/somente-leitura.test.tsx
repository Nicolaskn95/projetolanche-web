import { render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AreaAlteravel, TEXTO_SOMENTE_LEITURA } from '@/componentes/painel/area-alteravel';
import { TelaAparencia } from '@/componentes/painel/aparencia/tela-aparencia';
import { TelaCardapio } from '@/componentes/painel/cardapio/tela-cardapio';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaCupons } from '@/componentes/painel/cupons/tela-cupons';
import { TelaEntrega } from '@/componentes/painel/entrega/tela-entrega';
import { TelaEntregadores } from '@/componentes/painel/entregadores/tela-entregadores';
import { TelaLoja } from '@/componentes/painel/loja/tela-loja';
import { TelaPagamentos } from '@/componentes/painel/pagamentos/tela-pagamentos';
import { TelaPedidos } from '@/componentes/painel/pedidos/tela-pedidos';
import { TelaWhatsapp } from '@/componentes/painel/whatsapp/tela-whatsapp';
import { ProvedorSessao } from '@/sessao/provedor-sessao';
import { ProvedorSom } from '@/tempo-real/provedor-som';

import { configurarBaseApi, type RespostaSimulada, simularRespostasApi } from '../../apoio/api';
import { sessaoLojista } from '../../apoio/autenticacao';
import { cardapioPreenchido } from '../../apoio/cardapio';
import { cupomFrete } from '../../apoio/cupons';
import { contagemNoPeriodo, entregadorJoao, zonaCentro } from '../../apoio/entregas';
import { lojaPreenchida } from '../../apoio/lojas';
import { conexaoDesconectada, pixPlataformaLigado } from '../../apoio/pagamentos';
import { pedidoPainelNovo } from '../../apoio/pedidos';
import { whatsappDesconectado } from '../../apoio/whatsapp';

const estado = vi.hoisted(() => ({ somenteLeitura: true }));
vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);
vi.mock('@/componentes/painel/situacao-loja', async (importarOriginal) => ({
  ...(await importarOriginal<typeof import('@/componentes/painel/situacao-loja')>()),
  useSomenteLeitura: () => estado.somenteLeitura,
}));

/* Painel somente leitura nas telas de alteração (RF33, RF14; E6-2, E6-3). */

function abrir(tela: ReactElement, ...respostas: RespostaSimulada[]) {
  simularRespostasApi([200, sessaoLojista], ...respostas);
  render(
    <ProvedorSessao>
      <CascaPainel>{tela}</CascaPainel>
    </ProvedorSessao>,
  );
}

const telasDeAlteracao: ReadonlyArray<readonly [string, ReactElement, RespostaSimulada[], string]> = [
  ['cardápio', <TelaCardapio key="a" />, [[200, cardapioPreenchido]], 'Categorias'],
  ['loja', <TelaLoja key="b" />, [[200, lojaPreenchida]], 'Contato e endereço'],
  ['aparência', <TelaAparencia key="c" />, [[200, lojaPreenchida]], 'Cor principal'],
  ['cupons', <TelaCupons key="d" />, [[200, { cupons: [cupomFrete] }]], 'Novo cupom'],
  ['entrega', <TelaEntrega key="e" />, [[200, { zonas: [zonaCentro] }]], 'Novo bairro'],
  [
    'entregadores',
    <TelaEntregadores key="f" />,
    [[200, { entregadores: [entregadorJoao] }], [200, contagemNoPeriodo]],
    'Novo entregador',
  ],
  ['pagamentos', <TelaPagamentos key="g" />, [[200, conexaoDesconectada], [200, pixPlataformaLigado]], 'Conectar'],
  ['WhatsApp', <TelaWhatsapp key="h" />, [[200, whatsappDesconectado]], 'Gerar QR Code'],
];

function controles(raiz: HTMLElement): HTMLElement[] {
  return [...raiz.querySelectorAll<HTMLElement>('button, input, select, textarea')];
}

describe('painel somente leitura', () => {
  beforeEach(() => {
    configurarBaseApi();
    estado.somenteLeitura = true;
  });

  it.each(telasDeAlteracao)('%s: desabilita as ações, mostra o texto e mantém os dados', async (_nome, tela, respostas, ancora) => {
    abrir(tela, ...respostas);
    const textos = await screen.findAllByText(TEXTO_SOMENTE_LEITURA);
    const areas = textos.map((texto) => texto.nextElementSibling as HTMLElement);
    for (const area of areas) {
      expect(area.tagName).toBe('FIELDSET');
      expect(area).toBeDisabled();
    }
    expect(await screen.findAllByText(new RegExp(ancora, 'u'))).not.toHaveLength(0);
    const dentro = areas.flatMap(controles);
    expect(dentro.length).toBeGreaterThan(0);
    for (const controle of dentro) {
      expect(controle).toBeDisabled();
    }
  });

  it('pedidos: o Kanban continua com as ações habilitadas', async () => {
    abrir(<ProvedorSom><TelaPedidos /></ProvedorSom>, [200, { pedidos: [pedidoPainelNovo] }], [200, { pedidos: [] }]);
    await screen.findByRole('region', { name: 'Novo' });
    expect(screen.queryByText(TEXTO_SOMENTE_LEITURA)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recusar' })).toBeEnabled();
    expect(screen.getByRole('button', { name: /^Marcar como/u })).toBeEnabled();
  });

  it('entregadores: o filtro de período continua habilitado', async () => {
    abrir(<TelaEntregadores />, [200, { entregadores: [entregadorJoao] }], [200, contagemNoPeriodo]);
    await screen.findByRole('form', { name: 'Novo entregador' });
    const filtros = controles(document.body).filter((c) => !c.closest('fieldset[disabled]') && c.closest('main'));
    expect(filtros.length).toBeGreaterThan(0);
    for (const filtro of filtros) expect(filtro).toBeEnabled();
  });

  it('com o painel editável não mostra o texto e nada fica desabilitado', async () => {
    estado.somenteLeitura = false;
    abrir(<TelaCupons />, [200, { cupons: [cupomFrete] }]);
    await screen.findByRole('form', { name: 'Novo cupom' });
    expect(screen.queryByText(TEXTO_SOMENTE_LEITURA)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cadastrar cupom' })).toBeEnabled();
  });

  it('a peça envolve o conteúdo sem mudar o que ele mostra', () => {
    render(
      <AreaAlteravel>
        <button type="button">Salvar</button>
      </AreaAlteravel>,
    );
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  });
});
