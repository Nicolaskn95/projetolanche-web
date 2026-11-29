import { describe, expect, it, vi } from 'vitest';

import type { ConexaoProvedorPix, ConfiguracaoPixPlataforma } from '@/contratos';
import { avisosDaPlataforma } from '@/pagamentos/aviso-plataforma';

import { conexaoConectada, conexaoDesconectada, pixPlataformaDesligado, pixPlataformaLigado } from '../apoio/pagamentos';

vi.mock('@/contratos', async (original) => ({
  ...(await original<typeof import('@/contratos')>()),
  ROTULOS_PROVEDOR_PIX: { mercado_pago: 'Mercado Pago', outro_provedor: 'Outro Pay' },
}));

// Hoje o contrato só tem o Mercado Pago; o outro provedor existe só aqui, para provar o texto da seção 11.40.
const outroProvedor = { ativo: true, provedor: 'outro_provedor' } as unknown as ConfiguracaoPixPlataforma;
const lojaNoOutro = { ...conexaoConectada, provedor: 'outro_provedor' } as unknown as ConexaoProvedorPix;

describe('avisosDaPlataforma', () => {
  it('PIX ligado e mesmo provedor: sem aviso', () => {
    expect(avisosDaPlataforma(conexaoConectada, pixPlataformaLigado)).toEqual([]);
  });

  it('PIX desligado: diz que a plataforma desativou', () => {
    expect(avisosDaPlataforma(conexaoDesconectada, pixPlataformaDesligado)).toEqual([
      'PIX desativado pela plataforma.',
    ]);
  });

  it('loja conectada a outro provedor: explica e manda conectar no da plataforma', () => {
    expect(avisosDaPlataforma(lojaNoOutro, pixPlataformaLigado)).toEqual([
      'Sua conta está conectada ao Outro Pay, mas a plataforma usa o Mercado Pago. ' +
        'Conecte sua conta no Mercado Pago para voltar a receber PIX.',
    ]);
  });

  it('loja desconectada não tem provedor para comparar', () => {
    expect(avisosDaPlataforma(conexaoDesconectada, outroProvedor)).toEqual([]);
  });
});
