import type { AssinaturaLoja } from '@/contratos';

import { dataEHoraNaLoja } from './data-hora-loja';

/** A faixa do painel (RF33, RF14): o texto e se leva à tela de assinatura. */
export interface AvisoAssinatura {
  readonly texto: string;
  readonly comLink: boolean;
}

const PAINEL_SOMENTE_LEITURA =
  'O cardápio continua visível, mas a loja não recebe pedidos e o painel fica somente leitura';

function avisoInadimplente({ fimTeste, vencimentoEm, bloqueioEm }: AssinaturaLoja): AvisoAssinatura {
  const vencimento = dataEHoraNaLoja(vencimentoEm);
  const bloqueio = dataEHoraNaLoja(bloqueioEm);
  const texto =
    vencimentoEm === fimTeste
      ? `Seu teste grátis terminou em ${vencimento}. Assine um plano até ${bloqueio} para a loja não ser bloqueada.`
      : `A mensalidade de ${vencimento} está em aberto. Se o pagamento não for confirmado até ${bloqueio}, a loja será bloqueada.`;
  return { texto, comLink: true };
}

function avisoBloqueada({ bloqueioEm, bloqueadaPeloSuperAdmin }: AssinaturaLoja): AvisoAssinatura {
  if (bloqueadaPeloSuperAdmin) {
    return { texto: `Sua loja foi bloqueada pela administração da plataforma. ${PAINEL_SOMENTE_LEITURA}.`, comLink: false };
  }
  return {
    texto: `Loja bloqueada por falta de pagamento desde ${dataEHoraNaLoja(bloqueioEm)}. ${PAINEL_SOMENTE_LEITURA} até o pagamento.`,
    comLink: true,
  };
}

/** O aviso de cada situação da loja; `teste` e `ativa` não têm (textos da seção 11.37). */
export function avisoDaAssinatura(assinatura: AssinaturaLoja): AvisoAssinatura | null {
  if (assinatura.situacaoLoja === 'inadimplente') return avisoInadimplente(assinatura);
  if (assinatura.situacaoLoja === 'bloqueada') return avisoBloqueada(assinatura);
  return null;
}
