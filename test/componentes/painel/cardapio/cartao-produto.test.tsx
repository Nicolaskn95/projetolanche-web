import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { CartaoProduto, type PropriedadesCartaoProduto } from '@/componentes/painel/cardapio/cartao-produto';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { categoriaLanches, grupoAdicionais, produtoXSalada } from '../../../apoio/cardapio';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

function renderizar(alteracoes: Partial<PropriedadesCartaoProduto> = {}) {
  render(
    <ProvedorSessao>
      <ul>
        <CartaoProduto
          produto={produtoXSalada}
          nomesDosGrupos={[]}
          categorias={[categoriaLanches]}
          gruposOpcoes={[grupoAdicionais]}
          posicao={1}
          total={1}
          ocupado={false}
          acabouDeSerEditado={false}
          aoSalvar={vi.fn()}
          aoMudarFoto={vi.fn()}
          aoAlternarEsgotado={vi.fn()}
          aoMover={vi.fn()}
          aoExcluir={vi.fn()}
          {...alteracoes}
        />
      </ul>
    </ProvedorSessao>,
  );
}

describe('CartaoProduto: resumo', () => {
  it('mostra a descrição como parágrafo e o nome sem riscar quando há estoque', () => {
    renderizar();
    expect(screen.getByText(produtoXSalada.descricao).tagName).toBe('P');
    expect(screen.getByText(produtoXSalada.nome).className).not.toContain('line-through');
  });

  it('risca o nome do produto esgotado', () => {
    renderizar({ produto: { ...produtoXSalada, esgotado: true } });
    expect(screen.getByText(produtoXSalada.nome).className).toContain('line-through');
  });

  it('não cria parágrafo de descrição nem lista de grupos quando não há', () => {
    renderizar({ produto: { ...produtoXSalada, descricao: '' } });
    expect(document.querySelector('p.line-clamp-2')).toBeNull();
    expect(screen.queryByRole('list', { name: 'Grupos de opções' })).toBeNull();
  });

  it('lista os nomes dos grupos do produto', () => {
    renderizar({ nomesDosGrupos: ['Adicionais'] });
    expect(screen.getByRole('list', { name: 'Grupos de opções' })).toHaveTextContent('Adicionais');
  });
});
