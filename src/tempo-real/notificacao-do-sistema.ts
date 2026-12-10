import type { PedidoPainel } from '@/contratos';
import { TEXTO_DADOS_CLIENTE_EXCLUIDOS } from '@/utilitarios/cliente-excluido';

const CHAVE = 'projetolanche:painel:notificacao';
const ICONE = '/marca/pagmenu-icone-192.png';

/** A permissão do navegador; `indisponivel` quando ele não mostra notificações (sem a API ou fora de contexto seguro). */
export type Permissao = 'granted' | 'default' | 'denied' | 'indisponivel';

/** Lê a permissão agora: o lojista pode mudá-la nas configurações do navegador a qualquer hora (S4-22). */
export function lerPermissao(): Permissao {
  if (typeof Notification === 'undefined' || window.isSecureContext === false) {
    return 'indisponivel';
  }
  return Notification.permission;
}

/** Pede a permissão ao navegador (precisa ser chamada num clique); fechar sem responder deixa `default`. */
export function pedirPermissao(): Promise<Permissao> {
  return Notification.requestPermission();
}

/** Sem registro (`null`), quebrado ou sem `ligada`: estoura aqui ou vale desligada. */
export function lerNotificacaoLigada(): boolean {
  try {
    const valor = JSON.parse(localStorage.getItem(CHAVE) as string) as { ligada?: unknown };
    return valor.ligada === true;
  } catch {
    return false;
  }
}

/** Guarda só `{ ligada }` no aparelho (S4-22); sem armazenamento, vale até recarregar. */
export function guardarNotificacaoLigada(ligada: boolean): void {
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ ligada }));
  } catch {
    // A notificação segue funcionando, só não fica lembrada.
  }
}

/**
 * Mostra "Novo pedido #N" com o nome do cliente (ou o texto de dados excluídos), `tag` = id do
 * pedido e o ícone do PagMenu; nenhum outro dado (S4-22). O clique chama `aoClicar` e fecha.
 * Devolve `false` se o navegador não deixou criar (ex.: Chrome no Android pede service worker).
 */
export function mostrarNotificacao(pedido: PedidoPainel, aoClicar: () => void): boolean {
  try {
    const notificacao = new Notification(`Novo pedido #${pedido.numero}`, {
      body: pedido.cliente === null ? TEXTO_DADOS_CLIENTE_EXCLUIDOS : pedido.cliente.nome,
      tag: pedido.id,
      icon: ICONE,
    });
    notificacao.onclick = () => {
      aoClicar();
      notificacao.close();
    };
    return true;
  } catch {
    return false;
  }
}
