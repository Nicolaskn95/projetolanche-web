import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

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

afterEach(() => {
  cleanup();
  // O carrinho fica no localStorage (RF03): cada teste começa com o aparelho limpo.
  globalThis.localStorage?.clear();
});
