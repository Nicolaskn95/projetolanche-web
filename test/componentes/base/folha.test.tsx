import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { fecharFolha } from '@/componentes/base/folha';

describe('fecharFolha', () => {
  it('fora de uma folha, não faz nada', () => {
    render(
      <button type="button" onClick={fecharFolha}>
        Solto
      </button>,
    );

    expect(() => fireEvent.click(screen.getByRole('button', { name: 'Solto' }))).not.toThrow();
  });
});
