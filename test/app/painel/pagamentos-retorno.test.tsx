import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import PaginaRetornoConexao, { metadata } from '@/app/painel/(interno)/pagamentos/retorno/page';

import { CODIGO_OAUTH, ESTADO_OAUTH } from '../../apoio/pagamentos';

vi.mock('next/navigation', async () => (await import('../../apoio/navegacao')).moduloNavegacaoSimulado);
vi.mock('@/sessao/provedor-sessao', () => ({
  useSessao: () => ({ chamarAutenticado: () => new Promise(() => undefined) }),
}));

async function abrir(parametros: Record<string, string | string[] | undefined>) {
  render(await PaginaRetornoConexao({ searchParams: Promise.resolve(parametros) }));
}

describe('página /painel/pagamentos/retorno (RNF08)', () => {
  it('não envia o Referer: o código do OAuth está na URL', () => {
    expect(metadata.referrer).toBe('no-referrer');
    expect(metadata.title).toBe('Conectando o PIX');
  });

  it('com code e state na URL, começa a concluir a conexão', async () => {
    await abrir({ code: CODIGO_OAUTH, state: ESTADO_OAUTH });

    expect(screen.getByText('Concluindo a conexão do PIX…')).toBeVisible();
  });

  it('com parâmetro repetido, usa o primeiro valor', async () => {
    await abrir({ code: [CODIGO_OAUTH, 'outro'], state: [ESTADO_OAUTH, 'outro'] });

    expect(screen.getByText('Concluindo a conexão do PIX…')).toBeVisible();
  });

  it('com error na URL, diz que a conexão não foi concluída', async () => {
    await abrir({ error: 'access_denied' });

    expect(screen.getByText('A conexão não foi concluída.')).toBeVisible();
  });
});
