import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { AvisoSom } from '@/componentes/painel/aviso-som';
import { ProvedorSom, useAlertaSonoro } from '@/tempo-real/provedor-som';

import { ContextoAudioFalso } from '../apoio/audio';

/* O som do painel (R4-3, S4-4): vive acima das telas e a escolha fica lembrada no aparelho. */

const CHAVE = 'projetolanche:painel:som';

function TelaDoSom() {
  const { escolhido, ligado, alternar, tocar } = useAlertaSonoro();
  return (
    <section>
      {escolhido && <button onClick={alternar}>{ligado ? 'Desligar som' : 'Ligar som'}</button>}
      <button onClick={tocar}>Tocar</button>
    </section>
  );
}

/** Duas "telas" do painel sob o mesmo provedor, com o aviso da casca em cima de ambas. */
function Painel() {
  const [tela, setTela] = useState<'pedidos' | 'loja'>('pedidos');
  return (
    <ProvedorSom>
      <AvisoSom />
      <button onClick={() => setTela(tela === 'pedidos' ? 'loja' : 'pedidos')}>Trocar de tela</button>
      {tela === 'pedidos' ? <TelaDoSom /> : <p>Outra tela</p>}
    </ProvedorSom>
  );
}

const alertasTocados = () => ContextoAudioFalso.criados.flatMap((contexto) => contexto.sons).length / 2;
const guardado = () => JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as unknown;
const aviso = () => screen.queryByText('Ative o som para ouvir um alerta a cada pedido novo.');
const gravar = (escolhido: boolean, ligado: boolean) => localStorage.setItem(CHAVE, JSON.stringify({ escolhido, ligado }));

describe('ProvedorSom e AvisoSom', () => {
  it('na primeira vez mostra o aviso em qualquer tela e o ícone de som ainda não existe', async () => {
    const usuario = userEvent.setup();
    render(<Painel />);

    expect(aviso()).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Desligar som' })).toBeNull();
    await usuario.click(screen.getByRole('button', { name: 'Trocar de tela' }));
    expect(aviso()).toBeVisible();
  });

  it('"Ativar som" libera o áudio, liga, lembra e some; o ícone aparece e o aviso não volta ao trocar de tela', async () => {
    const usuario = userEvent.setup();
    render(<Painel />);

    await usuario.click(screen.getByRole('button', { name: 'Ativar som' }));

    expect(guardado()).toEqual({ escolhido: true, ligado: true, som: 'bipe' });
    expect(aviso()).toBeNull();
    expect(ContextoAudioFalso.criados[0].retomadas).toBe(1);
    expect(screen.getByRole('button', { name: 'Desligar som' })).toBeVisible();
    await usuario.click(screen.getByRole('button', { name: 'Trocar de tela' }));
    await usuario.click(screen.getByRole('button', { name: 'Trocar de tela' }));
    expect(aviso()).toBeNull();
    expect(ContextoAudioFalso.criados).toHaveLength(1);
    await usuario.click(screen.getByRole('button', { name: 'Tocar' }));
    expect(alertasTocados()).toBe(1);
  });

  it('"Agora não" desliga, lembra e some; nenhum som toca e o áudio não é liberado', async () => {
    const usuario = userEvent.setup();
    render(<Painel />);

    await usuario.click(screen.getByRole('button', { name: 'Agora não' }));

    expect(guardado()).toEqual({ escolhido: true, ligado: false, som: 'bipe' });
    expect(aviso()).toBeNull();
    expect(screen.getByRole('button', { name: 'Ligar som' })).toBeVisible();
    await usuario.click(screen.getByRole('button', { name: 'Tocar' }));
    expect(alertasTocados()).toBe(0);
    expect(ContextoAudioFalso.criados).toHaveLength(0);
  });

  it('antes da escolha um gesto qualquer não libera o áudio nem toca som', async () => {
    const usuario = userEvent.setup();
    render(<Painel />);

    await usuario.click(document.body);
    await usuario.keyboard('a');
    await usuario.click(screen.getByRole('button', { name: 'Tocar' }));

    expect(ContextoAudioFalso.criados).toHaveLength(0);
    expect(alertasTocados()).toBe(0);
    expect(aviso()).toBeVisible();
  });

  it('depois de recarregar com som ligado: sem aviso, ícone e o primeiro gesto libera o áudio uma vez só', async () => {
    gravar(true, true);
    const usuario = userEvent.setup();
    render(<Painel />);

    expect(aviso()).toBeNull();
    expect(screen.getByRole('button', { name: 'Desligar som' })).toBeVisible();
    expect(ContextoAudioFalso.criados).toHaveLength(0);

    await usuario.keyboard('a');
    expect(ContextoAudioFalso.criados[0].retomadas).toBe(1);
    await usuario.click(document.body);
    expect(ContextoAudioFalso.criados[0].retomadas).toBe(1);
    await usuario.click(screen.getByRole('button', { name: 'Tocar' }));
    expect(alertasTocados()).toBe(1);
  });

  it('depois de recarregar com som desligado: sem aviso, "Ligar som" e nenhum gesto libera o áudio', async () => {
    gravar(true, false);
    const usuario = userEvent.setup();
    render(<Painel />);
    await usuario.keyboard('a');
    await usuario.click(screen.getByRole('button', { name: 'Tocar' }));

    expect(aviso()).toBeNull();
    expect(screen.getByRole('button', { name: 'Ligar som' })).toBeVisible();
    expect(ContextoAudioFalso.criados).toHaveLength(0);
    expect(alertasTocados()).toBe(0);
  });

  it('ligar pelo ícone libera o áudio no mesmo clique e guarda; desligar guarda e silencia', async () => {
    gravar(true, false);
    const usuario = userEvent.setup();
    render(<Painel />);

    await usuario.click(screen.getByRole('button', { name: 'Ligar som' }));
    expect(guardado()).toEqual({ escolhido: true, ligado: true, som: 'bipe' });
    expect(ContextoAudioFalso.criados[0].retomadas).toBe(1);
    await usuario.click(screen.getByRole('button', { name: 'Tocar' }));
    expect(alertasTocados()).toBe(1);

    await usuario.click(screen.getByRole('button', { name: 'Desligar som' }));
    expect(guardado()).toEqual({ escolhido: true, ligado: false, som: 'bipe' });
    await usuario.click(screen.getByRole('button', { name: 'Tocar' }));
    expect(alertasTocados()).toBe(1);
  });

  it.each([
    '{"ativado":true,"ligado":true}',
    '{"escolhido":"sim","ligado":true}',
    '{"escolhido":true}',
    '{"ligado":true}',
    'null',
    'quebrado',
  ])('registro antigo, incompleto ou estranho (%s) vale como sem escolha: o aviso aparece', (registro) => {
    localStorage.setItem(CHAVE, registro);
    render(<Painel />);

    expect(aviso()).toBeVisible();
  });

  it('sem armazenamento do navegador o som funciona, só não fica lembrado', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const usuario = userEvent.setup();
    render(<Painel />);

    await usuario.click(screen.getByRole('button', { name: 'Ativar som' }));
    await usuario.click(screen.getByRole('button', { name: 'Tocar' }));

    expect(aviso()).toBeNull();
    expect(alertasTocados()).toBe(1);
    vi.restoreAllMocks();
  });

  it('o aviso e o gancho fora do provedor dizem qual provedor falta', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<TelaDoSom />)).toThrow('useAlertaSonoro precisa estar dentro de ProvedorSom.');
    vi.restoreAllMocks();
  });
});
