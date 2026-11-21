/*
 * Emissor falso do tempo real (seção 3.8): substitui o `socket.io-client` em todos os testes
 * (`configuracao.ts`), para nenhum chegar à rede. Cada `io()` cria um `SocketFalso`, guardado em
 * `socketsCriados`; o teste faz o papel do servidor com os métodos `simular...`.
 */
import { act } from '@testing-library/react';

type Ouvinte = (...argumentos: unknown[]) => void;
type Auth = object | ((devolver: (dados: object) => void) => void);

export class SocketFalso {
  private readonly ouvintes = new Map<string, Ouvinte[]>();
  /** Quantas vezes a tela pediu para conectar. */
  pedidosDeConexao = 0;
  /** A tela fechou a conexão (`disconnect` do lado do cliente). */
  fechado = false;

  constructor(
    readonly url: string,
    readonly opcoes: { readonly path?: string; readonly autoConnect?: boolean; readonly auth?: Auth },
  ) {}

  on(evento: string, ouvinte: Ouvinte): this {
    this.ouvintes.set(evento, [...(this.ouvintes.get(evento) ?? []), ouvinte]);
    return this;
  }

  connect(): this {
    this.pedidosDeConexao += 1;
    return this;
  }

  disconnect(): this {
    this.fechado = true;
    return this;
  }

  /** O `auth` que o handshake levaria agora (a função é chamada, como faz o cliente real). */
  lerAuth(): object | undefined {
    const { auth } = this.opcoes;
    if (typeof auth !== 'function') {
      return auth;
    }
    let dados: object | undefined;
    auth((recebidos) => {
      dados = recebidos;
    });
    return dados;
  }

  private emitir(evento: string, ...argumentos: unknown[]) {
    act(() => {
      for (const ouvinte of this.ouvintes.get(evento) ?? []) {
        ouvinte(...argumentos);
      }
    });
  }

  /** O servidor aceitou a conexão. */
  simularConexao() {
    this.emitir('connect');
  }

  /** O servidor emitiu um evento com esta carga. */
  simularEvento(nome: string, carga: unknown) {
    this.emitir(nome, carga);
  }

  /** A conexão caiu, com o motivo que o Socket.io dá (ex: `io server disconnect`). */
  simularDesconexao(motivo: string) {
    this.emitir('disconnect', motivo);
  }
}

export const socketsCriados: SocketFalso[] = [];

/** O último socket criado; falha se nenhum foi. */
export function ultimoSocket(): SocketFalso {
  const socket = socketsCriados.at(-1);
  if (!socket) {
    throw new Error('Nenhuma conexão de tempo real foi aberta.');
  }
  return socket;
}

/** O módulo `socket.io-client` falso, para `vi.mock`. */
export const moduloSocketFalso = {
  io(url: string, opcoes: SocketFalso['opcoes']) {
    const socket = new SocketFalso(url, opcoes);
    socketsCriados.push(socket);
    return socket;
  },
};
