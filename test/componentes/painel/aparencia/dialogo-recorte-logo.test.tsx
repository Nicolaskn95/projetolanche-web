import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DialogoRecorteLogo } from '@/componentes/painel/aparencia/dialogo-recorte-logo';

import { simularCanvasRecorte, simularLeituraImagem } from '../../../apoio/imagem';

describe('DialogoRecorteLogo', () => {
  const arquivo = new File([new Uint8Array(8)], 'marca.jpg', { type: 'image/jpeg' });

  beforeEach(() => {
    simularLeituraImagem(1600, 800);
  });

  it('ajusta o zoom pelo controle deslizante e arrasta com ponteiro, refletindo no recorte gerado', async () => {
    const { drawImage } = simularCanvasRecorte();
    const aoConfirmar = vi.fn();
    render(
      <DialogoRecorteLogo
        arquivo={arquivo}
        urlPrevia="blob:marca"
        dimensoes={{ largura: 1600, altura: 800 }}
        aoConfirmar={aoConfirmar}
        aoCancelar={vi.fn()}
      />,
    );

    const dialogo = screen.getByRole('dialog', { name: 'Recortar logo' });
    expect(dialogo).toBeVisible();
    const previa = screen.getByAltText('Prévia do recorte do logo');
    expect(previa).toHaveAttribute('src', 'blob:marca');
    expect(previa).toHaveAttribute('draggable', 'false');
    expect(screen.getByText('100%')).toBeInTheDocument();

    const zoom = screen.getByLabelText('Zoom');
    fireEvent.change(zoom, { target: { value: '2' } });
    expect(screen.getByText('200%')).toBeInTheDocument();

    const area = screen.getByRole('group', { name: /Área de recorte do logo/i });
    // Mover sem iniciar arraste não altera nada.
    fireEvent.pointerMove(area, { clientX: 50, clientY: 50 });
    fireEvent.pointerDown(area, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(area, { pointerId: 1, clientX: 170, clientY: 135 });
    fireEvent.pointerUp(area, { pointerId: 1 });
    // Depois de soltar, novos movimentos são ignorados.
    fireEvent.pointerMove(area, { pointerId: 1, clientX: 300, clientY: 300 });

    await userEvent.click(screen.getByRole('button', { name: 'Usar recorte' }));

    await vi.waitFor(() => expect(aoConfirmar).toHaveBeenCalledTimes(1));
    const gerado = aoConfirmar.mock.calls[0][0] as File;
    expect(gerado).toBeInstanceOf(File);
    expect(gerado.name).toBe('marca.jpg');
    expect(gerado.type).toBe('image/png');
    // Em 1600x800 com zoom 2, escala = 280/800*2 = 0.7; dx=+70 -> x = 600 - 100 = 500; dy=+35 -> y = 200 - 50 = 150; lado = 400.
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 500, 150, 400, 400, 0, 0, 400, 400);
  });

  it('permite posicionar pelas setas do teclado e ignora outras teclas', async () => {
    const { drawImage } = simularCanvasRecorte();
    const aoConfirmar = vi.fn();
    render(
      <DialogoRecorteLogo
        arquivo={arquivo}
        urlPrevia="blob:marca"
        dimensoes={{ largura: 800, altura: 800 }}
        aoConfirmar={aoConfirmar}
        aoCancelar={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Zoom'), { target: { value: '2' } });
    const area = screen.getByRole('group', { name: /Área de recorte do logo/i });
    expect(area).toHaveAttribute('tabindex', '0');
    fireEvent.keyDown(area, { key: 'Enter' });
    fireEvent.keyDown(area, { key: 'ArrowRight' });
    fireEvent.keyDown(area, { key: 'ArrowRight' });
    fireEvent.keyDown(area, { key: 'ArrowLeft' });
    fireEvent.keyDown(area, { key: 'ArrowDown' });
    fireEvent.keyDown(area, { key: 'ArrowUp' });
    fireEvent.keyDown(area, { key: 'ArrowUp' });

    await userEvent.click(screen.getByRole('button', { name: 'Usar recorte' }));

    await vi.waitFor(() => expect(aoConfirmar).toHaveBeenCalledTimes(1));
    // Saldo: x = +10, y = -10; escala = 0.7 -> sx = 200 - 10/0.7, sy = 200 - (-10)/0.7.
    const [, sx, sy, lado] = drawImage.mock.calls[0] as [unknown, number, number, number];
    expect(sx).toBeCloseTo(200 - 10 / 0.7, 5);
    expect(sy).toBeCloseTo(200 + 10 / 0.7, 5);
    expect(lado).toBe(400);
  });

  it('reduzir o zoom traz a posição de volta para dentro dos limites', async () => {
    const { drawImage } = simularCanvasRecorte();
    const aoConfirmar = vi.fn();
    render(
      <DialogoRecorteLogo
        arquivo={arquivo}
        urlPrevia="blob:marca"
        dimensoes={{ largura: 800, altura: 800 }}
        aoConfirmar={aoConfirmar}
        aoCancelar={vi.fn()}
      />,
    );

    const zoom = screen.getByLabelText('Zoom');
    fireEvent.change(zoom, { target: { value: '2' } });
    const area = screen.getByRole('group', { name: /Área de recorte do logo/i });
    fireEvent.pointerDown(area, { pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(area, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerCancel(area);
    fireEvent.change(zoom, { target: { value: '1' } });

    await userEvent.click(screen.getByRole('button', { name: 'Usar recorte' }));

    await vi.waitFor(() => expect(aoConfirmar).toHaveBeenCalledTimes(1));
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 800, 800, 0, 0, 800, 800);
  });

  it('Cancelar chama aoCancelar sem gerar recorte', async () => {
    const aoConfirmar = vi.fn();
    const aoCancelar = vi.fn();
    render(
      <DialogoRecorteLogo
        arquivo={arquivo}
        urlPrevia="blob:marca"
        dimensoes={{ largura: 800, altura: 800 }}
        aoConfirmar={aoConfirmar}
        aoCancelar={aoCancelar}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(aoCancelar).toHaveBeenCalledTimes(1);
    expect(aoConfirmar).not.toHaveBeenCalled();
  });

  it('enquanto recorta, mostra Recortando… e desabilita Cancelar', async () => {
    let finalizarBlob: BlobCallback = () => undefined;
    const { toBlob } = simularCanvasRecorte();
    toBlob.mockImplementation((callback: BlobCallback) => {
      finalizarBlob = callback;
    });
    const aoConfirmar = vi.fn();
    render(
      <DialogoRecorteLogo
        arquivo={arquivo}
        urlPrevia="blob:marca"
        dimensoes={{ largura: 800, altura: 800 }}
        aoConfirmar={aoConfirmar}
        aoCancelar={vi.fn()}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Usar recorte' }));

    expect(screen.getByRole('button', { name: 'Recortando…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    finalizarBlob(new Blob(['png'], { type: 'image/png' }));
    await vi.waitFor(() => expect(aoConfirmar).toHaveBeenCalledTimes(1));
  });

  it('mostra o aviso quando falha ao recortar no canvas e reabilita os botões', async () => {
    simularCanvasRecorte(null, true);
    const aoConfirmar = vi.fn();
    render(
      <DialogoRecorteLogo
        arquivo={arquivo}
        urlPrevia="blob:marca"
        dimensoes={{ largura: 800, altura: 800 }}
        aoConfirmar={aoConfirmar}
        aoCancelar={vi.fn()}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Usar recorte' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível ler esta imagem. Escolha outra.',
    );
    expect(screen.getByRole('button', { name: 'Usar recorte' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeEnabled();
    expect(aoConfirmar).not.toHaveBeenCalled();
  });
});
