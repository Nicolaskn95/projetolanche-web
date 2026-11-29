import { afterEach, describe, expect, it, vi } from 'vitest';

import { avisarPainelSomenteLeitura, ouvirPainelSomenteLeitura } from '@/servicos/api/aviso-somente-leitura';
import { chamarRotaComCorpo } from '@/servicos/api/cliente-http';
import { rotaObterAssinatura } from '@/contratos';

import { configurarBaseApi, simularRespostaApi } from '../../apoio/api';
import { respostaErro } from '../../apoio/autenticacao';

describe('aviso de painel somente leitura', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('avisa quem ouve e deixa de avisar depois de cancelar', () => {
    const ouvinte = vi.fn();
    const cancelar = ouvirPainelSomenteLeitura(ouvinte);
    avisarPainelSomenteLeitura();
    cancelar();
    avisarPainelSomenteLeitura();
    expect(ouvinte).toHaveBeenCalledTimes(1);
  });

  it('o cliente HTTP avisa na recusa PAINEL_SOMENTE_LEITURA e ainda lança o erro', async () => {
    configurarBaseApi();
    simularRespostaApi(403, respostaErro('PAINEL_SOMENTE_LEITURA', 'Somente leitura.'));
    const ouvinte = vi.fn();
    const cancelar = ouvirPainelSomenteLeitura(ouvinte);
    await expect(chamarRotaComCorpo(rotaObterAssinatura, {})).rejects.toMatchObject({
      codigo: 'PAINEL_SOMENTE_LEITURA',
    });
    cancelar();
    expect(ouvinte).toHaveBeenCalledTimes(1);
  });

  it('outro erro não avisa', async () => {
    configurarBaseApi();
    simularRespostaApi(403, respostaErro('ACESSO_NEGADO'));
    const ouvinte = vi.fn();
    const cancelar = ouvirPainelSomenteLeitura(ouvinte);
    await expect(chamarRotaComCorpo(rotaObterAssinatura, {})).rejects.toBeDefined();
    cancelar();
    expect(ouvinte).not.toHaveBeenCalled();
  });
});
