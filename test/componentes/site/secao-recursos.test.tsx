import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SecaoRecursos } from '@/componentes/site/secao-recursos';

describe('SecaoRecursos', () => {
  it('exibe os recursos reais da plataforma para o lojista', () => {
    const { container } = render(<SecaoRecursos />);

    expect(container.querySelector('#recursos')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'O que a loja ganha' })).toBeInTheDocument();

    const titulosEsperados = [
      'Cardápio com fotos e esgotados',
      'Visual com a marca da loja',
      'Cupons de desconto',
      'Clientes e faturamento do mês',
      'Taxas por bairro e entregadores',
      'Horário, pausa e pedido mínimo',
    ];

    for (const titulo of titulosEsperados) {
      expect(screen.getByRole('heading', { level: 3, name: titulo })).toBeInTheDocument();
    }
  });
});
