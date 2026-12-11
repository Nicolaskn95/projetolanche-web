import { describe, expect, it } from 'vitest';

import type { ConexaoProvedorPix, ConfiguracaoPixPlataforma } from '@/contratos';
import { avisosDaPlataforma } from '@/pagamentos/aviso-plataforma';

import { conexaoConectada, conexaoDesconectada, pixPlataformaDesligado, pixPlataformaLigado } from '../apoio/pagamentos';

const plataformaPagBank: ConfiguracaoPixPlataforma = { ativo: true, provedor: 'pagbank' };
const lojaNoPagBank: ConexaoProvedorPix = { ...conexaoConectada, provedor: 'pagbank' };

describe('avisosDaPlataforma', () => {
  it('PIX ligado e mesmo provedor: sem aviso', () => {
    expect(avisosDaPlataforma(conexaoConectada, pixPlataformaLigado)).toEqual([]);
  });

  it('PIX desligado: diz que a plataforma desativou', () => {
    expect(avisosDaPlataforma(conexaoDesconectada, pixPlataformaDesligado)).toEqual([
      'PIX desativado pela plataforma.',
    ]);
  });

  it('loja no PagBank e plataforma no Mercado Pago: explica e manda conectar no da plataforma', () => {
    expect(avisosDaPlataforma(lojaNoPagBank, pixPlataformaLigado)).toEqual([
      'Sua conta está conectada ao PagBank, mas a plataforma usa o Mercado Pago. ' +
        'Conecte sua conta no Mercado Pago para voltar a receber PIX.',
    ]);
  });

  it('loja no Mercado Pago e plataforma no PagBank: explica e manda conectar no PagBank', () => {
    expect(avisosDaPlataforma(conexaoConectada, plataformaPagBank)).toEqual([
      'Sua conta está conectada ao Mercado Pago, mas a plataforma usa o PagBank. ' +
        'Conecte sua conta no PagBank para voltar a receber PIX.',
    ]);
  });

  it('loja desconectada não tem provedor para comparar', () => {
    expect(avisosDaPlataforma(conexaoDesconectada, plataformaPagBank)).toEqual([]);
  });
});
