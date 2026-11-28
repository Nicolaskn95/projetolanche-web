import type { LojaPublica, MotivoIndisponibilidade } from '@/contratos';
import { quandoAbre } from '@/utilitarios/data-hora-loja';

/** O que a API diz sobre a loja receber pedidos agora (RF20); a tela não recalcula. */
export type DisponibilidadeLoja = Pick<
  LojaPublica,
  'recebendoPedidos' | 'motivoIndisponibilidade' | 'proximaAberturaEm'
>;

const DA_PRA_VER_O_CARDAPIO = 'Você pode ver o cardápio enquanto isso.';

/** Fechada, quando volta a abrir; sem nenhuma faixa de horário, a API manda `null`. */
function quandoReabre(proximaAberturaEm: string | null): string {
  return proximaAberturaEm ? `${quandoAbre(proximaAberturaEm, new Date())}.` : 'Ela está sem horário de funcionamento definido.';
}

/** Motivo em destaque e o que vem depois dele, por motivo de indisponibilidade. */
const TEXTOS: Readonly<Record<MotivoIndisponibilidade, (proximaAberturaEm: string | null) => [string, string]>> = {
  bloqueada: () => ['Esta loja não está recebendo pedidos no momento.', ''],
  sem_endereco: () => ['A loja ainda não está recebendo pedidos.', DA_PRA_VER_O_CARDAPIO],
  pausada: () => ['A loja não está recebendo pedidos agora.', DA_PRA_VER_O_CARDAPIO],
  fechada: (proximaAberturaEm) => [
    'A loja está fechada agora.',
    `${quandoReabre(proximaAberturaEm)} Você pode ver o cardápio, mas ela não está recebendo pedidos.`,
  ],
};

/**
 * Aviso da loja que não recebe pedidos (RF20): o motivo e, fechada, o próximo horário de
 * abertura. O cliente continua vendo o cardápio e montando o item; o bloqueio fica no checkout.
 * O mesmo componente e o mesmo texto aparecem no cardápio e na personalização (decisão 4 da
 * etapa 1). Sem motivo informado, vale o texto da pausa.
 */
export function AvisoLojaIndisponivel({ disponibilidade }: { readonly disponibilidade: DisponibilidadeLoja }) {
  if (disponibilidade.recebendoPedidos) return null;
  const { motivoIndisponibilidade } = disponibilidade;
  const textos = motivoIndisponibilidade === null ? TEXTOS.pausada : TEXTOS[motivoIndisponibilidade];
  const [motivo, depois] = textos(disponibilidade.proximaAberturaEm);
  return (
    <p role="status" className="rounded-2xl border border-borda bg-superficie px-4 py-3 text-sm leading-relaxed">
      <strong className="font-semibold">{motivo}</strong>{depois && ` ${depois}`}
    </p>
  );
}
