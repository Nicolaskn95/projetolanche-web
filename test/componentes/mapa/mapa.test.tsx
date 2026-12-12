import { act, fireEvent, render, screen } from '@testing-library/react';
import L from 'leaflet';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Mapa } from '@/componentes/mapa/mapa';

// O Mapa real (Leaflet no jsdom): os demais testes usam o dublê de `apoio/mapa-falso`.
vi.unmock('@/componentes/mapa/mapa');

const centro = { latitude: -23.5503, longitude: -46.6339 };

function pinoDoMapa() {
  return document.querySelector<HTMLElement>('.leaflet-marker-icon');
}

async function abrir(propriedades: Partial<Parameters<typeof Mapa>[0]> = {}) {
  const resultado = render(<Mapa rotulo="Mapa da loja" centro={centro} zoom={17} {...propriedades} />);
  await screen.findByRole('group', { name: 'Mapa da loja' });
  return resultado;
}

describe('Mapa: provedor e atribuição', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_MAPA_URL_TILES', 'https://tiles.exemplo.test/{z}/{x}/{y}.png');
    vi.stubEnv('NEXT_PUBLIC_MAPA_ATRIBUICAO', '© Provedor de teste');
  });

  it('mostra a atribuição do provedor configurado no canto do mapa', async () => {
    await abrir();

    expect(document.querySelector('.leaflet-control-attribution')).toHaveTextContent('© Provedor de teste');
  });

  it('tem uma só atribuição, sem o prefixo do Leaflet', async () => {
    await abrir();

    expect(document.querySelectorAll('.leaflet-control-attribution')).toHaveLength(1);
    expect(document.querySelector('.leaflet-control-attribution')?.textContent?.trim()).toBe('© Provedor de teste');
  });

  it('sem URL de imagens configurada o mapa abre sem camada de imagens nem atribuição', async () => {
    vi.stubEnv('NEXT_PUBLIC_MAPA_URL_TILES', '');
    vi.stubEnv('NEXT_PUBLIC_MAPA_ATRIBUICAO', '© Provedor de teste');

    await abrir();

    expect(document.querySelector('.leaflet-tile-pane')?.children).toHaveLength(0);
    expect(document.querySelector('.leaflet-control-attribution')).not.toHaveTextContent('Provedor');
  });

  it('sem pino e sem círculo mostra só o mapa', async () => {
    await abrir();

    expect(pinoDoMapa()).toBeNull();
    expect(document.querySelector('.leaflet-overlay-pane path')).toBeNull();
  });
});

describe('Mapa: aviso', () => {
  it('mostra o aviso sobre o mapa, anunciado pelo leitor de tela', async () => {
    await abrir({ aviso: 'Arraste o pino até a loja.' });

    expect(screen.getByRole('status')).toHaveTextContent('Arraste o pino até a loja.');
  });

  it('sem aviso não mostra caixa', async () => {
    await abrir();

    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('Mapa: pino', () => {
  it('o pino aparece com nome para o leitor de tela e é focável pelo teclado', async () => {
    await abrir({ pino: { coordenadas: centro, arrastavel: true }, rotuloPino: 'Pino da loja' });

    const pino = screen.getByRole('button', { name: 'Pino da loja. Use as setas para mover.' });
    expect(pino).toHaveAttribute('tabindex', '0');
  });

  it('pino arrastável liga o arrastar; pino fixo não', async () => {
    const { rerender } = await abrir({ pino: { coordenadas: centro, arrastavel: true } });
    expect(pinoDoMapa()).toHaveClass('leaflet-marker-draggable');

    rerender(<Mapa rotulo="Mapa da loja" centro={centro} zoom={17} pino={{ coordenadas: centro, arrastavel: false }} />);

    expect(pinoDoMapa()).not.toHaveClass('leaflet-marker-draggable');
  });

  it.each([
    ['ArrowRight', 'longitude', 1],
    ['ArrowLeft', 'longitude', -1],
    ['ArrowUp', 'latitude', 1],
    ['ArrowDown', 'latitude', -1],
  ] as const)('a seta %s anda com o pino e devolve as novas coordenadas', async (tecla, eixo, sentido) => {
    const aoMoverPino = vi.fn();
    await abrir({ pino: { coordenadas: centro, arrastavel: true }, aoMoverPino });

    fireEvent.keyDown(pinoDoMapa() as HTMLElement, { key: tecla });

    expect(aoMoverPino).toHaveBeenCalledTimes(1);
    const novas = aoMoverPino.mock.calls[0][0] as typeof centro;
    expect((novas[eixo] - centro[eixo]) * sentido).toBeGreaterThan(0);
    const outroEixo = eixo === 'latitude' ? 'longitude' : 'latitude';
    expect(novas[outroEixo]).toBeCloseTo(centro[outroEixo], 4);
  });

  it('ao soltar o pino arrastado devolve onde ele ficou', async () => {
    const aoMoverPino = vi.fn();
    const criados: L.Marker[] = [];
    const adicionar = L.Marker.prototype.addTo;
    vi.spyOn(L.Marker.prototype, 'addTo').mockImplementation(function (this: L.Marker, mapa) {
      criados.push(this);
      return adicionar.call(this, mapa);
    });
    await abrir({ pino: { coordenadas: centro, arrastavel: true }, aoMoverPino });

    criados[0].setLatLng([-23.5614, -46.6558]);
    criados[0].fire('dragend');

    expect(aoMoverPino).toHaveBeenCalledWith({ latitude: -23.5614, longitude: -46.6558 });
  });

  it('Shift anda mais que a seta sozinha', async () => {
    const aoMoverPino = vi.fn();
    await abrir({ pino: { coordenadas: centro, arrastavel: true }, aoMoverPino });

    fireEvent.keyDown(pinoDoMapa() as HTMLElement, { key: 'ArrowRight' });
    fireEvent.keyDown(pinoDoMapa() as HTMLElement, { key: 'ArrowRight', shiftKey: true });

    const [[curto], [longo]] = aoMoverPino.mock.calls as [[typeof centro], [typeof centro]];
    expect(longo.longitude - curto.longitude).toBeGreaterThan(curto.longitude - centro.longitude);
  });

  it('sem quem ouça, mover o pino por teclado ou arrastando não quebra', async () => {
    const criados: L.Marker[] = [];
    const adicionar = L.Marker.prototype.addTo;
    vi.spyOn(L.Marker.prototype, 'addTo').mockImplementation(function (this: L.Marker, mapa) {
      criados.push(this);
      return adicionar.call(this, mapa);
    });
    await abrir({ pino: { coordenadas: centro, arrastavel: true } });

    const erros: ErrorEvent[] = [];
    const guardar = (evento: ErrorEvent) => {
      evento.preventDefault();
      erros.push(evento);
    };
    window.addEventListener('error', guardar);

    fireEvent.keyDown(pinoDoMapa() as HTMLElement, { key: 'ArrowRight' });
    expect(() => criados[0].fire('dragend')).not.toThrow();

    window.removeEventListener('error', guardar);
    expect(erros).toEqual([]);
  });

  it('outras teclas não movem o pino', async () => {
    const aoMoverPino = vi.fn();
    await abrir({ pino: { coordenadas: centro, arrastavel: true }, aoMoverPino });

    fireEvent.keyDown(pinoDoMapa() as HTMLElement, { key: 'a' });

    expect(aoMoverPino).not.toHaveBeenCalled();
  });

  it('o pino muda de lugar quando a tela manda outras coordenadas, e some quando ela tira o pino', async () => {
    const aoMoverPino = vi.fn();
    const outroLugar = { latitude: centro.latitude + 0.01, longitude: centro.longitude };
    const { rerender } = await abrir({ pino: { coordenadas: centro, arrastavel: true }, aoMoverPino });

    rerender(<Mapa rotulo="Mapa da loja" centro={centro} zoom={17} pino={{ coordenadas: outroLugar, arrastavel: true }} aoMoverPino={aoMoverPino} />);
    fireEvent.keyDown(pinoDoMapa() as HTMLElement, { key: 'ArrowRight' });
    expect((aoMoverPino.mock.calls[0][0] as typeof centro).latitude).toBeCloseTo(outroLugar.latitude, 3);

    rerender(<Mapa rotulo="Mapa da loja" centro={centro} zoom={17} />);
    expect(pinoDoMapa()).toBeNull();
  });
});

describe('Mapa: círculo', () => {
  it('desenha o círculo do raio e o tira quando ele some', async () => {
    const { rerender } = await abrir({ circuloMetros: 3000 });
    expect(document.querySelector('.leaflet-overlay-pane path')).not.toBeNull();

    rerender(<Mapa rotulo="Mapa da loja" centro={centro} zoom={17} />);

    expect(document.querySelector('.leaflet-overlay-pane path')).toBeNull();
  });
});

describe('Mapa: ciclo de vida', () => {
  it('ao sair da tela o mapa é desmontado', async () => {
    const { unmount } = await abrir({ pino: { coordenadas: centro, arrastavel: true } });

    act(() => unmount());

    expect(document.querySelector('.leaflet-container')).toBeNull();
  });
});
