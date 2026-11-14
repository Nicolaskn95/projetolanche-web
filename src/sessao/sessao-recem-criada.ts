import type { Sessao } from '@/contratos';

/**
 * Sessão devolvida por `entrar` ou `cadastrarLojista`, à espera do provedor do painel.
 * As telas de acesso e o painel têm layouts diferentes, então o provedor só monta depois
 * da navegação; sem esta entrega ele renovaria pelo cookie logo após o login. Fica só em
 * memória, como o resto da sessão, e é entregue uma única vez.
 */
let sessaoPendente: Sessao | undefined;

export function guardarSessaoRecemCriada(sessao: Sessao): void {
  sessaoPendente = sessao;
}

export function retirarSessaoRecemCriada(): Sessao | undefined {
  const sessao = sessaoPendente;
  sessaoPendente = undefined;
  return sessao;
}
