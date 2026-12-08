import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { ProvedorSom, useAlertaSonoro } from '@/tempo-real/provedor-som';

import { ContextoAudioFalso } from '../apoio/audio';

/* O som do painel (R4-3, S4-4): vive acima das telas e a escolha fica lembrada no aparelho. */

const CHAVE = 'projetolanche:painel:som';

function TelaDoSom() {
  const { ativo, ativar, ligado, alternar, tocar } = useAlertaSonoro();
  return (
    <section>
      {/* Como na tela de pedidos, o convite e o ícone são elementos distintos: o toque que ativa não vira clique no ícone. */}
      {ativo ? <button key="icone" onClick={alternar}>{ligado ? 'Desligar som' : 'Ligar som'}</button> : <button key="convite" onClick={ativar}>Ativar som</button>}
      <button onClick={tocar}>Tocar</button>
    </section>
  );
}

/** Duas "telas" do painel sob o mesmo provedor: trocar de uma para a outra é sair de Pedidos e voltar. */
function Painel() {
  const [tela, setTela] = useState<'pedidos' | 'loja'>('pedidos');
  return (
    <ProvedorSom>
      <button onClick={() => setTela(tela === 'pedidos' ? 'loja' : 'pedidos')}>Trocar de tela</button>
      {tela === 'pedidos' ? <TelaDoSom /> : <p>Outra tela</p>}
    </ProvedorSom>
  );
}

const alertasTocados = () => ContextoAudioFalso.criados.flatMap((contexto) => contexto.sons).length / 2;
const guardado = () => JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as unknown;

describe('ProvedorSom', () => {
  it('na primeira vez mostra "Ativar som"; ativar guarda a escolha e vale ao sair de Pedidos e voltar', async () => {
    const usuario = userEvent.setup();
    render(<Painel />);

    await usuario.click(screen.getByRole('button', { name: 'Ativar som' }));
    expect(guardado()).toEqual({ ativado: true, ligado: true });

    await usuario.click(screen.getByRole('button', { name: 'Trocar de tela' }));
    await usuario.click(screen.getByRole('button', { name: 'Trocar de tela' }));

    expect(screen.queryByRole('button', { name: 'Ativar som' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Desligar som' })).toBeVisible();
    expect(ContextoAudioFalso.criados).toHaveLength(1);
  });

  it('ligado e desligado se mantém ao trocar de tela e fica guardado', async () => {
    const usuario = userEvent.setup();
    render(<Painel />);
    await usuario.click(screen.getByRole('button', { name: 'Ativar som' }));
    await usuario.click(screen.getByRole('button', { name: 'Desligar som' }));
    expect(guardado()).toEqual({ ativado: true, ligado: false });

    await usuario.click(screen.getByRole('button', { name: 'Trocar de tela' }));
    await usuario.click(screen.getByRole('button', { name: 'Trocar de tela' }));
    expect(screen.getByRole('button', { name: 'Ligar som' })).toBeVisible();
    await usuario.click(screen.getByRole('button', { name: 'Tocar' }));
    expect(alertasTocados()).toBe(0);

    await usuario.click(screen.getByRole('button', { name: 'Ligar som' }));
    expect(guardado()).toEqual({ ativado: true, ligado: true });
    await usuario.click(screen.getByRole('button', { name: 'Tocar' }));
    expect(alertasTocados()).toBe(1);
  });

  it('depois de recarregar, com a escolha lembrada, mostra o ícone sem o aviso e ativa o som no primeiro gesto', async () => {
    localStorage.setItem(CHAVE, JSON.stringify({ ativado: true, ligado: true }));
    const usuario = userEvent.setup();
    render(<Painel />);

    expect(screen.queryByRole('button', { name: 'Ativar som' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Desligar som' })).toBeVisible();
    expect(ContextoAudioFalso.criados).toHaveLength(0);

    await usuario.keyboard('a');
    expect(ContextoAudioFalso.criados).toHaveLength(1);
    await usuario.click(screen.getByRole('button', { name: 'Tocar' }));
    expect(alertasTocados()).toBe(1);
  });

  it('o gesto em qualquer lugar ativa o som uma vez só; depois dele os cliques não mexem mais no áudio', async () => {
    const usuario = userEvent.setup();
    render(<Painel />);

    await usuario.click(document.body);
    expect(screen.getByRole('button', { name: 'Desligar som' })).toBeVisible();
    expect(ContextoAudioFalso.criados[0].retomadas).toBe(1);

    await usuario.keyboard('a');
    await usuario.click(document.body);
    expect(ContextoAudioFalso.criados[0].retomadas).toBe(1);
  });

  it('lembra o desligado: depois de recarregar o ícone vem como "Ligar som" e nada toca', async () => {
    localStorage.setItem(CHAVE, JSON.stringify({ ativado: true, ligado: false }));
    const usuario = userEvent.setup();
    render(<Painel />);
    await usuario.keyboard('a');

    expect(screen.getByRole('button', { name: 'Ligar som' })).toBeVisible();
    await usuario.click(screen.getByRole('button', { name: 'Tocar' }));
    expect(alertasTocados()).toBe(0);
  });

  it.each(['{"ativado":"sim","ligado":true}', '{"ativado":true}', '{"ligado":true}'])('registro incompleto ou estranho (%s) vale como primeira vez', (registro) => {
    localStorage.setItem(CHAVE, registro);
    render(<Painel />);

    expect(screen.getByRole('button', { name: 'Ativar som' })).toBeVisible();
  });

  it('registro "null" no aparelho vale como primeira vez', () => {
    localStorage.setItem(CHAVE, 'null');
    render(<Painel />);

    expect(screen.getByRole('button', { name: 'Ativar som' })).toBeVisible();
  });

  it('registro que não é JSON vale como primeira vez', () => {
    localStorage.setItem(CHAVE, 'quebrado');
    render(<Painel />);

    expect(screen.getByRole('button', { name: 'Ativar som' })).toBeVisible();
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

    expect(alertasTocados()).toBe(1);
    vi.restoreAllMocks();
  });

  it('o gancho fora do provedor diz qual provedor falta', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<TelaDoSom />)).toThrow('useAlertaSonoro precisa estar dentro de ProvedorSom.');
    vi.restoreAllMocks();
  });
});
