import { vi } from 'vitest';

type Permissao = 'granted' | 'default' | 'denied';

/** A `Notification` do navegador, falsa: nenhuma notificação de verdade; cada uma criada fica em `criadas`. */
export class NotificacaoFalsa {
  static criadas: NotificacaoFalsa[] = [];
  static permission: Permissao = 'default';
  /** O que o navegador responde quando o lojista decide (ou `default`, se fecha sem responder). */
  static respostaDoPedido: Permissao = 'granted';
  static pedidosDePermissao = 0;
  static falharAoCriar = false;

  onclick: (() => void) | null = null;
  fechada = false;

  constructor(
    readonly titulo: string,
    readonly opcoes: { body?: string; tag?: string; icon?: string },
  ) {
    if (NotificacaoFalsa.falharAoCriar) {
      throw new TypeError('Illegal constructor');
    }
    NotificacaoFalsa.criadas.push(this);
  }

  close() {
    this.fechada = true;
  }

  static requestPermission(): Promise<Permissao> {
    NotificacaoFalsa.pedidosDePermissao += 1;
    NotificacaoFalsa.permission = NotificacaoFalsa.respostaDoPedido;
    return Promise.resolve(NotificacaoFalsa.permission);
  }
}

/** Instala a `Notification` falsa com a permissão dada; `vi.unstubAllGlobals` (da configuração) a tira. */
export function instalarNotificacaoFalsa(permissao: Permissao) {
  NotificacaoFalsa.criadas = [];
  NotificacaoFalsa.permission = permissao;
  NotificacaoFalsa.respostaDoPedido = 'granted';
  NotificacaoFalsa.pedidosDePermissao = 0;
  NotificacaoFalsa.falharAoCriar = false;
  vi.stubGlobal('Notification', NotificacaoFalsa);
}
