import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Abas } from '@/componentes/base/abas';

const ABAS = [
  { id: 'um', nome: 'Um' },
  { id: 'dois', nome: 'Dois' },
];

/* O resto do comportamento das abas é conferido na tela Loja (tela-loja-abas.test.tsx). */
describe('Abas', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('no celular, a barra rola até a aba aberta ficar no meio', () => {
    // Barra de 300 de largura, aba aberta de 100 que começa em 400: o meio dela (450) vai para o meio da barra (150).
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100);
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(300);

    render(
      <Abas rotulo="Partes" abas={ABAS} atual="dois" aoEscolher={() => undefined}>
        conteúdo
      </Abas>,
    );

    expect(screen.getByRole('tablist', { name: 'Partes' }).scrollLeft).toBe(300);
  });
});
