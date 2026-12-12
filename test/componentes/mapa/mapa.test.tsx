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

describe('Mapa: alça do raio', () => {
  const alca = () => screen.getByRole('button', { name: /Alça do raio/ });

  function marcadoresCriados() {
    const criados: L.Marker[] = [];
    const adicionar = L.Marker.prototype.addTo;
    vi.spyOn(L.Marker.prototype, 'addTo').mockImplementation(function (this: L.Marker, mapa) {
      criados.push(this);
      return adicionar.call(this, mapa);
    });
    return criados;
  }

  it('só aparece quando a tela pede (círculo e quem ouça o raio)', async () => {
    const { rerender } = await abrir({ circuloMetros: 3000 });
    expect(screen.queryByRole('button', { name: /Alça do raio/ })).toBeNull();

    rerender(<Mapa rotulo="Mapa da loja" centro={centro} zoom={17} aoMudarCirculo={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /Alça do raio/ })).toBeNull();

    rerender(<Mapa rotulo="Mapa da loja" centro={centro} zoom={17} circuloMetros={3000} aoMudarCirculo={vi.fn()} />);
    expect(alca()).toHaveAttribute('tabindex', '0');
    expect(alca()).toHaveAccessibleName('Alça do raio: 3 km. Use as setas para mudar o raio.');
  });

  it('a alça fica na borda do círculo, à distância do raio, e pode ser arrastada', async () => {
    const criados = marcadoresCriados();
    const { rerender } = await abrir({ circuloMetros: 3000, aoMudarCirculo: vi.fn() });

    const mapa = criados[0];
    const distancia = () => L.latLng(centro.latitude, centro.longitude).distanceTo(mapa.getLatLng());
    expect(distancia()).toBeGreaterThan(2990);
    expect(distancia()).toBeLessThan(3010);
    expect(mapa.getLatLng().lng).toBeGreaterThan(centro.longitude);
    expect(alca().closest('.leaflet-marker-icon')).toHaveClass('leaflet-marker-draggable');

    rerender(<Mapa rotulo="Mapa da loja" centro={centro} zoom={17} circuloMetros={5000} aoMudarCirculo={vi.fn()} />);
    expect(distancia()).toBeGreaterThan(4990);
    expect(distancia()).toBeLessThan(5010);
  });

  it('arrastar a alça avisa o raio em metros pela distância dela ao centro, durante o arraste', async () => {
    const aoMudarCirculo = vi.fn();
    const criados = marcadoresCriados();
    await abrir({ circuloMetros: 3000, aoMudarCirculo });

    const marcador = criados[0];
    const deslocamento = 2000 / (111_195 * Math.cos((centro.latitude * Math.PI) / 180));
    marcador.setLatLng([centro.latitude, centro.longitude + deslocamento]);
    marcador.fire('drag');

    expect(aoMudarCirculo).toHaveBeenCalledTimes(1);
    expect(aoMudarCirculo.mock.calls[0][0]).toBeGreaterThan(1990);
    expect(aoMudarCirculo.mock.calls[0][0]).toBeLessThan(2010);
  });

  it.each([
    ['ArrowRight', false, 3100],
    ['ArrowUp', false, 3100],
    ['ArrowLeft', false, 2900],
    ['ArrowDown', false, 2900],
    ['ArrowRight', true, 4000],
    ['ArrowLeft', true, 2000],
  ])('a seta %s (Shift: %s) muda o raio para %i m', async (key, shiftKey, esperado) => {
    const aoMudarCirculo = vi.fn();
    await abrir({ circuloMetros: 3000, aoMudarCirculo });

    fireEvent.keyDown(alca(), { key, shiftKey });

    expect(aoMudarCirculo).toHaveBeenCalledWith(esperado);
  });

  it('outras teclas não mudam o raio', async () => {
    const aoMudarCirculo = vi.fn();
    await abrir({ circuloMetros: 3000, aoMudarCirculo });

    fireEvent.keyDown(alca(), { key: 'a' });

    expect(aoMudarCirculo).not.toHaveBeenCalled();
  });

  it('a alça acompanha o círculo quando a tela muda o raio, e some com ele', async () => {
    const aoMudarCirculo = vi.fn();
    const { rerender } = await abrir({ circuloMetros: 3000, aoMudarCirculo });

    rerender(<Mapa rotulo="Mapa da loja" centro={centro} zoom={17} circuloMetros={5000} aoMudarCirculo={aoMudarCirculo} />);
    expect(alca()).toHaveAccessibleName('Alça do raio: 5 km. Use as setas para mudar o raio.');
    fireEvent.keyDown(alca(), { key: 'ArrowRight' });
    expect(aoMudarCirculo).toHaveBeenCalledWith(5100);

    rerender(<Mapa rotulo="Mapa da loja" centro={centro} zoom={17} aoMudarCirculo={aoMudarCirculo} />);
    expect(screen.queryByRole('button', { name: /Alça do raio/ })).toBeNull();
  });
});

describe('Mapa: vista', () => {
  function vistasPedidas() {
    return vi.spyOn(L.Map.prototype, 'setView');
  }

  it('vai ao centro e ao zoom da tela sem animar (o Leaflet ignora o zoom pedido durante outra animação)', async () => {
    const setView = vistasPedidas();
    const { rerender } = await abrir();

    rerender(<Mapa rotulo="Mapa da loja" centro={centro} zoom={11} />);

    expect(setView).toHaveBeenCalledTimes(2);
    expect(setView).toHaveBeenLastCalledWith([centro.latitude, centro.longitude], 11, expect.objectContaining({ animate: false }));
  });

  it('enquanto a alça é arrastada o zoom fica parado; ao soltar, vai ao último pedido', async () => {
    const criados: L.Marker[] = [];
    const adicionar = L.Marker.prototype.addTo;
    vi.spyOn(L.Marker.prototype, 'addTo').mockImplementation(function (this: L.Marker, mapa) {
      criados.push(this);
      return adicionar.call(this, mapa);
    });
    const aoMudarCirculo = vi.fn();
    const { rerender } = await abrir({ circuloMetros: 3000, aoMudarCirculo });
    const setView = vistasPedidas();
    setView.mockClear();

    criados[0].fire('dragstart');
    rerender(<Mapa rotulo="Mapa da loja" centro={centro} zoom={12} circuloMetros={5000} aoMudarCirculo={aoMudarCirculo} />);
    rerender(<Mapa rotulo="Mapa da loja" centro={centro} zoom={11} circuloMetros={8000} aoMudarCirculo={aoMudarCirculo} />);
    expect(setView).not.toHaveBeenCalled();

    criados[0].fire('dragend');
    expect(setView).toHaveBeenCalledTimes(1);
    expect(setView).toHaveBeenLastCalledWith([centro.latitude, centro.longitude], 11, expect.objectContaining({ animate: false }));

    rerender(<Mapa rotulo="Mapa da loja" centro={centro} zoom={10} circuloMetros={12000} aoMudarCirculo={aoMudarCirculo} />);
    expect(setView).toHaveBeenCalledTimes(2);
  });
});

describe('Mapa: ciclo de vida', () => {
  it('ao sair da tela o mapa é desmontado', async () => {
    const { unmount } = await abrir({ pino: { coordenadas: centro, arrastavel: true } });

    act(() => unmount());

    expect(document.querySelector('.leaflet-container')).toBeNull();
  });
});

describe('Mapa: toque', () => {
  const recipiente = () => screen.getByRole('group', { name: 'Mapa da loja' });

  it('tocar no mapa devolve onde o toque caiu', async () => {
    const aoTocarMapa = vi.fn();
    await abrir({ aoTocarMapa });

    fireEvent.click(recipiente(), { clientX: 0, clientY: 0 });

    expect(aoTocarMapa).toHaveBeenCalledTimes(1);
    const { latitude, longitude } = aoTocarMapa.mock.calls[0][0] as typeof centro;
    expect(latitude).toBeCloseTo(centro.latitude, 2);
    expect(longitude).toBeCloseTo(centro.longitude, 2);
  });

  it('Enter com o foco no mapa devolve o centro da vista; outra tecla, não', async () => {
    const aoTocarMapa = vi.fn();
    await abrir({ aoTocarMapa });

    fireEvent.keyDown(recipiente(), { key: 'a' });
    expect(aoTocarMapa).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(recipiente(), { key: 'Enter' })).toBe(false);

    const { latitude, longitude } = aoTocarMapa.mock.calls[0][0] as typeof centro;
    expect(latitude).toBeCloseTo(centro.latitude, 4);
    expect(longitude).toBeCloseTo(centro.longitude, 4);
  });

  it('Enter no pino não é toque no mapa', async () => {
    const aoTocarMapa = vi.fn();
    await abrir({ aoTocarMapa, pino: { coordenadas: centro, arrastavel: true } });

    fireEvent.keyDown(pinoDoMapa() as HTMLElement, { key: 'Enter' });

    expect(aoTocarMapa).not.toHaveBeenCalled();
  });

  it('quem deixa de ouvir não é mais avisado', async () => {
    const aoTocarMapa = vi.fn();
    const { rerender } = await abrir({ aoTocarMapa });

    rerender(<Mapa rotulo="Mapa da loja" centro={centro} zoom={17} />);
    fireEvent.click(recipiente(), { clientX: 0, clientY: 0 });
    fireEvent.keyDown(recipiente(), { key: 'Enter' });

    expect(aoTocarMapa).not.toHaveBeenCalled();
  });

  it('o zoom fica embaixo, longe do aviso', async () => {
    await abrir();

    expect(document.querySelector('.leaflet-bottom.leaflet-left .leaflet-control-zoom')).not.toBeNull();
    expect(document.querySelectorAll('.leaflet-control-zoom')).toHaveLength(1);
  });
});
