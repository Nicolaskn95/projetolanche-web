import { describe, expect, it } from 'vitest';

import { avisoDaAssinatura } from '@/utilitarios/aviso-assinatura';

import { assinaturaAutorizada, assinaturaEmTeste, assinaturaTesteVencido } from '../apoio/assinatura';

describe('avisoDaAssinatura', () => {
  it('não avisa com a loja em teste nem ativa', () => {
    expect(avisoDaAssinatura(assinaturaEmTeste)).toBeNull();
    expect(avisoDaAssinatura(assinaturaAutorizada)).toBeNull();
  });

  it('teste vencido: diz a data do fim do teste e a do bloqueio, com o link', () => {
    expect(avisoDaAssinatura(assinaturaTesteVencido)).toEqual({
      texto:
        'Seu teste grátis terminou em 25/11/2026 às 12:00. Assine um plano até 28/11/2026 às 12:00 para a loja não ser bloqueada.',
      comLink: true,
    });
  });

  it('mensalidade em aberto: texto da mensalidade, com o link', () => {
    const aviso = avisoDaAssinatura({
      ...assinaturaAutorizada,
      situacaoLoja: 'inadimplente',
      vencimentoEm: '2026-11-25T15:00:00.000Z',
      bloqueioEm: '2026-11-28T15:00:00.000Z',
    });
    expect(aviso).toEqual({
      texto:
        'A mensalidade de 25/11/2026 às 12:00 está em aberto. Se o pagamento não for confirmado até 28/11/2026 às 12:00, a loja será bloqueada.',
      comLink: true,
    });
  });

  it('bloqueada por falta de pagamento: diz desde quando, com o link', () => {
    expect(avisoDaAssinatura({ ...assinaturaTesteVencido, situacaoLoja: 'bloqueada' })).toEqual({
      texto:
        'Loja bloqueada por falta de pagamento desde 28/11/2026 às 12:00. O cardápio continua visível, mas a loja não recebe pedidos e o painel fica somente leitura até o pagamento.',
      comLink: true,
    });
  });

  it('bloqueada pelo Super Admin: texto da administração, sem link', () => {
    expect(
      avisoDaAssinatura({ ...assinaturaAutorizada, situacaoLoja: 'bloqueada', bloqueadaPeloSuperAdmin: true }),
    ).toEqual({
      texto:
        'Sua loja foi bloqueada pela administração da plataforma. O cardápio continua visível, mas a loja não recebe pedidos e o painel fica somente leitura.',
      comLink: false,
    });
  });
});
