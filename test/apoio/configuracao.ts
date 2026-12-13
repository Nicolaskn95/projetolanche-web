import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

import { ContextoAudioFalso } from './audio';
import { socketsCriados } from './tempo-real';

// Nenhum teste chega à rede pelo tempo real: o `socket.io-client` é o emissor falso (seção 3.8).
vi.mock('socket.io-client', async () => (await import('./tempo-real')).moduloSocketFalso);

// Nenhum teste de tela desenha mapa nem chama serviço de mapas: o `Mapa` é o dublê (o teste do Mapa desfaz isto).
vi.mock('@/componentes/mapa/mapa', async () => ({ Mapa: (await import('./mapa-falso')).MapaFalso }));

// O jsdom não tem Web Audio; o alerta sonoro do Kanban (RF09) toca num contexto falso.
globalThis.AudioContext = ContextoAudioFalso as unknown as typeof AudioContext;

/*
 * O jsdom tem o elemento <dialog>, mas não `showModal` nem `close`. Aqui eles fazem o mínimo
 * que o navegador faz e que as telas usam: abrir marca `open`; fechar tira `open` e avisa
 * com o evento `close`. Prender o foco e fechar com Esc ficam por conta do navegador. Os
 * testes que rodam no ambiente Node não têm DOM e pulam esta parte.
 */
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (this.hasAttribute('open')) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    }
  };
}

// O jsdom não desenha a tela, então não tem para onde rolar.
if (typeof Element !== 'undefined') {
  Element.prototype.scrollIntoView ??= () => undefined;
}

afterEach(() => {
  cleanup();
  // O carrinho fica no localStorage (RF03): cada teste começa com o aparelho limpo.
  globalThis.localStorage?.clear();
  socketsCriados.length = 0;
  ContextoAudioFalso.criados.length = 0;
});
