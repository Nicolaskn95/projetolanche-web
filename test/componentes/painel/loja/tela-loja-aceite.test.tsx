import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { LojaPainel } from '@/contratos';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaLoja } from '@/componentes/painel/loja/tela-loja';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { chamadaFeita, configurarBaseApi, simularRespostasApi, type RespostaSimulada } from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { lojaPreenchida } from '../../../apoio/lojas';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Tela Loja: prazo de aceite (RF37) e faixas da coluna Novo (item 14 da rc.3). */

async function abrirTela(loja: LojaPainel, ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, loja], ...depois);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaLoja />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('form', { name: 'Prazo de aceite' });
  return fetchSimulado;
}

function envio(fetchSimulado: ReturnType<typeof simularRespostasApi>) {
  const { url, opcoes } = chamadaFeita(fetchSimulado, 2);
  return { caminho: new URL(url).pathname, metodo: opcoes.method, corpo: JSON.parse(String(opcoes.body)) as unknown };
}

const formularioPrazo = () => screen.getByRole('form', { name: 'Prazo de aceite' });
const formularioFaixas = () => screen.getByRole('form', { name: 'Alertas da coluna Novo' });
const campoPrazo = () => within(formularioPrazo()).getByLabelText('Prazo de aceite (minutos)');
const campoAmarelo = () => within(formularioFaixas()).getByLabelText('Início do amarelo (%)');
const campoVermelho = () => within(formularioFaixas()).getByLabelText('Início do vermelho (%)');

async function trocar(campo: HTMLElement, texto: string) {
  await userEvent.clear(campo);
  if (texto !== '') {
    await userEvent.type(campo, texto);
  }
}

const salvarPrazo = () => userEvent.click(within(formularioPrazo()).getByRole('button', { name: 'Salvar prazo' }));
const salvarFaixas = () => userEvent.click(within(formularioFaixas()).getByRole('button', { name: 'Salvar alertas' }));

describe('TelaLoja: prazo de aceite (RF37)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra o prazo da loja e explica que o cancelamento automático não se desliga', async () => {
    await abrirTela({ ...lojaPreenchida, prazoAceiteMinutos: 25 });

    expect(campoPrazo()).toHaveValue('25');
    expect(formularioPrazo()).toHaveTextContent(
      'Pedido em Novo sem resposta nesse prazo é cancelado automaticamente e o cliente é avisado. O cancelamento automático não pode ser desligado. O novo prazo vale para os pedidos que chegarem depois de salvar.',
    );
  });

  it('salva o prazo digitado e confirma', async () => {
    const salva = { ...lojaPreenchida, prazoAceiteMinutos: 30 };
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, salva]);

    await trocar(campoPrazo(), '30');
    await salvarPrazo();

    expect(await within(formularioPrazo()).findByText('Prazo salvo.')).toBeVisible();
    expect(envio(fetchSimulado)).toEqual({
      caminho: '/api/painel/loja/prazo-aceite',
      metodo: 'PUT',
      corpo: { prazoAceiteMinutos: 30 },
    });
  });

  it.each([['4'], ['61'], ['']])('recusa %j sem chamar a API e põe o foco no campo', async (texto) => {
    const fetchSimulado = await abrirTela(lojaPreenchida);

    if (texto === '') {
      await userEvent.clear(campoPrazo());
    } else {
      await trocar(campoPrazo(), texto);
    }
    await salvarPrazo();

    expect(campoPrazo()).toHaveAccessibleDescription(expect.stringMatching(/de (pelo menos 5|no máximo 60) minutos/u));
    expect(campoPrazo()).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it.each([['5'], ['60']])('aceita o limite %s', async (texto) => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, lojaPreenchida]);

    await trocar(campoPrazo(), texto);
    await salvarPrazo();

    await within(formularioPrazo()).findByText('Prazo salvo.');
    expect(envio(fetchSimulado).corpo).toEqual({ prazoAceiteMinutos: Number(texto) });
  });

  it('só aceita dígitos no campo', async () => {
    await abrirTela(lojaPreenchida);

    await trocar(campoPrazo(), '1a2,5');

    expect(campoPrazo()).toHaveValue('125');
  });

  it('mostra o erro da API pelo código', async () => {
    await abrirTela(lojaPreenchida, [403, respostaErro('PAINEL_SOMENTE_LEITURA', 'Mensagem da API.')]);

    await salvarPrazo();

    expect(await within(formularioPrazo()).findByRole('alert')).toHaveTextContent('Mensagem da API.');
  });

  it('depois de salvar o prazo, as conversões das faixas usam o novo prazo', async () => {
    await abrirTela(lojaPreenchida, [200, { ...lojaPreenchida, prazoAceiteMinutos: 30 }]);

    await trocar(campoPrazo(), '30');
    await salvarPrazo();

    await within(formularioFaixas()).findByText(/amarelo aos 6 min, vermelho aos 12 min/u);
  });
});

describe('TelaLoja: alertas da coluna Novo (item 14)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra os percentuais da loja e a conversão em minutos do prazo atual', async () => {
    await abrirTela(lojaPreenchida);

    expect(campoAmarelo()).toHaveValue('20');
    expect(campoVermelho()).toHaveValue('40');
    expect(formularioFaixas()).toHaveTextContent('No prazo de 15 min: amarelo aos 3 min, vermelho aos 6 min.');
  });

  it('a conversão acompanha o que está sendo digitado', async () => {
    await abrirTela(lojaPreenchida);

    await trocar(campoAmarelo(), '10');
    await trocar(campoVermelho(), '50');

    expect(formularioFaixas()).toHaveTextContent('amarelo aos 1,5 min, vermelho aos 7,5 min');
  });

  it('salva os dois percentuais', async () => {
    const salva = { ...lojaPreenchida, faixasAceite: { percentualAmarelo: 10, percentualVermelho: 99 } };
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, salva]);

    await trocar(campoAmarelo(), '10');
    await trocar(campoVermelho(), '99');
    await salvarFaixas();

    expect(await within(formularioFaixas()).findByText('Alertas salvos.')).toBeVisible();
    expect(envio(fetchSimulado)).toEqual({
      caminho: '/api/painel/loja/faixas-aceite',
      metodo: 'PUT',
      corpo: { faixasAceite: { percentualAmarelo: 10, percentualVermelho: 99 } },
    });
  });

  it.each([['0', '1'], ['0', '99']])('aceita o limite %s e %s', async (amarelo, vermelho) => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, lojaPreenchida]);

    await trocar(campoAmarelo(), amarelo);
    await trocar(campoVermelho(), vermelho);
    await salvarFaixas();

    await within(formularioFaixas()).findByText('Alertas salvos.');
    expect(envio(fetchSimulado).corpo).toEqual({
      faixasAceite: { percentualAmarelo: Number(amarelo), percentualVermelho: Number(vermelho) },
    });
  });

  it.each([['40', '40'], ['50', '40'], ['10', '100']])(
    'recusa amarelo %s e vermelho %s sem chamar a API',
    async (amarelo, vermelho) => {
      const fetchSimulado = await abrirTela(lojaPreenchida);

      await trocar(campoAmarelo(), amarelo);
      await trocar(campoVermelho(), vermelho);
      await salvarFaixas();

      expect(campoVermelho()).toHaveAccessibleDescription(
        expect.stringMatching(/O amarelo deve começar antes do vermelho|menor que 100/u),
      );
      expect(campoVermelho()).toHaveFocus();
      expect(fetchSimulado).toHaveBeenCalledTimes(2);
    },
  );

  it.each([['campo do amarelo', '', '40', campoAmarelo], ['campo do vermelho', '20', '', campoVermelho]])(
    'percentual vazio (%s) é erro, não zero, e não chama a API',
    async (_nome, amarelo, vermelho, campoComErro) => {
      const fetchSimulado = await abrirTela(lojaPreenchida);

      await trocar(campoAmarelo(), amarelo);
      await trocar(campoVermelho(), vermelho);
      await salvarFaixas();

      expect(campoComErro()).toHaveAccessibleDescription(expect.stringContaining('Preencha o percentual.'));
      expect(campoComErro()).toHaveFocus();
      expect(fetchSimulado).toHaveBeenCalledTimes(2);
    },
  );

  it('mostra o detalhe da API no campo certo', async () => {
    await abrirTela(lojaPreenchida, [
      400,
      {
        codigo: 'VALIDACAO',
        mensagem: 'Confira os campos informados.',
        detalhes: [{ campo: 'faixasAceite.percentualAmarelo', mensagem: 'Amarelo recusado.' }],
      },
    ]);

    await salvarFaixas();

    expect(await within(formularioFaixas()).findByRole('alert')).toHaveTextContent('Confira os campos informados.');
    expect(campoAmarelo()).toHaveAccessibleDescription(expect.stringContaining('Amarelo recusado.'));
  });
});
