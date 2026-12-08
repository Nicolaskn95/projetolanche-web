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

/* Tela Loja: cartão "Aceite do pedido" (R4-1): prazo de aceite (RF37) e faixas da coluna Novo (item 14), um botão só. */

async function abrirTela(loja: LojaPainel, ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, loja], ...depois);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaLoja />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('form', { name: 'Aceite do pedido' });
  return fetchSimulado;
}

/** A chamada de índice 2 é a do prazo e a de 3 é a dos alertas (S4-1). */
function envio(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) {
  const { url, opcoes } = chamadaFeita(fetchSimulado, indice);
  return { caminho: new URL(url).pathname, metodo: opcoes.method, corpo: JSON.parse(String(opcoes.body)) as unknown };
}

const formulario = () => screen.getByRole('form', { name: 'Aceite do pedido' });
const campoPrazo = () => within(formulario()).getByLabelText('Prazo de aceite (minutos)');
const campoAmarelo = () => within(formulario()).getByLabelText('Início do amarelo (%)');
const campoVermelho = () => within(formulario()).getByLabelText('Início do vermelho (%)');

async function trocar(campo: HTMLElement, texto: string) {
  await userEvent.clear(campo);
  if (texto !== '') {
    await userEvent.type(campo, texto);
  }
}

const salvar = () => userEvent.click(within(formulario()).getByRole('button', { name: 'Salvar aceite' }));
const MENSAGEM_PRAZO = 'O prazo de aceite não foi salvo: Prazo recusado.';
const MENSAGEM_FAIXAS = 'Os alertas da coluna Novo não foram salvos: Alertas recusados.';
const falhaPrazo: RespostaSimulada = [400, respostaErro('VALIDACAO', 'Prazo recusado.')];
const falhaFaixas: RespostaSimulada = [400, respostaErro('VALIDACAO', 'Alertas recusados.')];

describe('TelaLoja: aceite do pedido, prazo (RF37)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra o prazo da loja e explica que o cancelamento automático não se desliga', async () => {
    await abrirTela({ ...lojaPreenchida, prazoAceiteMinutos: 25 });

    expect(campoPrazo()).toHaveValue('25');
    expect(formulario()).toHaveTextContent(
      'Pedido em Novo sem resposta nesse prazo é cancelado automaticamente e o cliente é avisado. O cancelamento automático não pode ser desligado. O novo prazo vale para os pedidos que chegarem depois de salvar.',
    );
  });

  it('salva o prazo e os alertas pelas duas rotas, nesta ordem, e confirma uma vez', async () => {
    const lojaDoPrazo = { ...lojaPreenchida, prazoAceiteMinutos: 30 };
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, lojaDoPrazo], [200, lojaDoPrazo]);

    await trocar(campoPrazo(), '30');
    await salvar();

    expect(await within(formulario()).findByText('Aceite salvo.')).toBeVisible();
    expect(envio(fetchSimulado, 2)).toEqual({
      caminho: '/api/painel/loja/prazo-aceite',
      metodo: 'PUT',
      corpo: { prazoAceiteMinutos: 30 },
    });
    expect(envio(fetchSimulado, 3)).toEqual({
      caminho: '/api/painel/loja/faixas-aceite',
      metodo: 'PUT',
      corpo: { faixasAceite: { percentualAmarelo: 20, percentualVermelho: 40 } },
    });
    expect(fetchSimulado).toHaveBeenCalledTimes(4);
  });

  it.each([['4'], ['61'], ['']])('recusa %j sem chamar a API e põe o foco no campo', async (texto) => {
    const fetchSimulado = await abrirTela(lojaPreenchida);

    await trocar(campoPrazo(), texto);
    await salvar();

    expect(campoPrazo()).toHaveAccessibleDescription(expect.stringMatching(/de (pelo menos 5|no máximo 60) minutos/u));
    expect(campoPrazo()).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it.each([['5'], ['60']])('aceita o limite %s', async (texto) => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, lojaPreenchida], [200, lojaPreenchida]);

    await trocar(campoPrazo(), texto);
    await salvar();

    await within(formulario()).findByText('Aceite salvo.');
    expect(envio(fetchSimulado, 2).corpo).toEqual({ prazoAceiteMinutos: Number(texto) });
  });

  it('só aceita dígitos no campo', async () => {
    await abrirTela(lojaPreenchida);

    await trocar(campoPrazo(), '1a2,5');

    expect(campoPrazo()).toHaveValue('125');
  });

  it('a frase acompanha o prazo digitado e some com o prazo vazio ou fora de 5 a 60 (S4-2)', async () => {
    await abrirTela(lojaPreenchida);
    expect(formulario()).toHaveTextContent('No prazo de 15 min: amarelo aos 3 min, vermelho aos 6 min.');

    await trocar(campoPrazo(), '30');
    expect(formulario()).toHaveTextContent('No prazo de 30 min: amarelo aos 6 min, vermelho aos 12 min.');

    for (const texto of ['', '4', '61']) {
      await trocar(campoPrazo(), texto);
      expect(formulario()).not.toHaveTextContent('No prazo de');
    }
    await trocar(campoPrazo(), '60');
    expect(formulario()).toHaveTextContent('No prazo de 60 min: amarelo aos 12 min, vermelho aos 24 min.');
  });
});

describe('TelaLoja: aceite do pedido, alertas da coluna Novo (item 14)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra os percentuais da loja e a conversão em minutos do prazo atual', async () => {
    await abrirTela(lojaPreenchida);

    expect(campoAmarelo()).toHaveValue('20');
    expect(campoVermelho()).toHaveValue('40');
    expect(formulario()).toHaveTextContent('No prazo de 15 min: amarelo aos 3 min, vermelho aos 6 min.');
  });

  it('a conversão acompanha o que está sendo digitado', async () => {
    await abrirTela(lojaPreenchida);

    await trocar(campoAmarelo(), '10');
    await trocar(campoVermelho(), '50');

    expect(formulario()).toHaveTextContent('amarelo aos 1,5 min, vermelho aos 7,5 min');
  });

  it('salva os dois percentuais', async () => {
    const salva = { ...lojaPreenchida, faixasAceite: { percentualAmarelo: 10, percentualVermelho: 99 } };
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, lojaPreenchida], [200, salva]);

    await trocar(campoAmarelo(), '10');
    await trocar(campoVermelho(), '99');
    await salvar();

    expect(await within(formulario()).findByText('Aceite salvo.')).toBeVisible();
    expect(envio(fetchSimulado, 3)).toEqual({
      caminho: '/api/painel/loja/faixas-aceite',
      metodo: 'PUT',
      corpo: { faixasAceite: { percentualAmarelo: 10, percentualVermelho: 99 } },
    });
  });

  it.each([['0', '1'], ['0', '99']])('aceita o limite %s e %s', async (amarelo, vermelho) => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, lojaPreenchida], [200, lojaPreenchida]);

    await trocar(campoAmarelo(), amarelo);
    await trocar(campoVermelho(), vermelho);
    await salvar();

    await within(formulario()).findByText('Aceite salvo.');
    expect(envio(fetchSimulado, 3).corpo).toEqual({
      faixasAceite: { percentualAmarelo: Number(amarelo), percentualVermelho: Number(vermelho) },
    });
  });

  it.each([['40', '40'], ['50', '40'], ['10', '100']])(
    'recusa amarelo %s e vermelho %s sem chamar a API',
    async (amarelo, vermelho) => {
      const fetchSimulado = await abrirTela(lojaPreenchida);

      await trocar(campoAmarelo(), amarelo);
      await trocar(campoVermelho(), vermelho);
      await salvar();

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
      await salvar();

      expect(campoComErro()).toHaveAccessibleDescription(expect.stringContaining('Preencha o percentual.'));
      expect(campoComErro()).toHaveFocus();
      expect(fetchSimulado).toHaveBeenCalledTimes(2);
    },
  );

  it('prazo inválido junto com percentual inválido mostra os dois erros e não envia nada', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida);

    await trocar(campoPrazo(), '4');
    await trocar(campoAmarelo(), '');
    await salvar();

    expect(campoPrazo()).toHaveAccessibleDescription(expect.stringContaining('5'));
    expect(campoAmarelo()).toHaveAccessibleDescription(expect.stringContaining('Preencha o percentual.'));
    expect(campoPrazo()).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });
});

describe('TelaLoja: aceite do pedido, falhas (S4-1)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('só o prazo falha: diz qual não foi salvo, os alertas valem e a tela fica com a loja dos alertas', async () => {
    const lojaDosAlertas = { ...lojaPreenchida, pausada: true };
    const fetchSimulado = await abrirTela(lojaPreenchida, falhaPrazo, [200, lojaDosAlertas]);

    await salvar();

    expect(await within(formulario()).findByRole('alert')).toHaveTextContent(MENSAGEM_PRAZO);
    expect(within(formulario()).queryByText('Aceite salvo.')).toBeNull();
    expect(fetchSimulado).toHaveBeenCalledTimes(4);
    expect(within(formulario()).getByRole('alert')).not.toHaveTextContent('alertas da coluna Novo');
    expect(screen.getByRole('region', { name: 'Pedidos pausados' })).toBeVisible();
  });

  it('só os alertas falham: diz qual não foi salvo e o prazo continua valendo', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, lojaPreenchida], falhaFaixas);

    await salvar();

    const aviso = await within(formulario()).findByRole('alert');
    expect(aviso).toHaveTextContent(MENSAGEM_FAIXAS);
    expect(aviso).not.toHaveTextContent('prazo de aceite não foi salvo');
    expect(within(formulario()).queryByText('Aceite salvo.')).toBeNull();
    expect(fetchSimulado).toHaveBeenCalledTimes(4);
  });

  it('as duas falham: a mensagem diz as duas', async () => {
    await abrirTela(lojaPreenchida, falhaPrazo, falhaFaixas);

    await salvar();

    const aviso = await within(formulario()).findByRole('alert');
    expect(aviso).toHaveTextContent(`${MENSAGEM_PRAZO} ${MENSAGEM_FAIXAS}`);
  });

  it('erro de campo vindo da API vai para o campo certo', async () => {
    await abrirTela(lojaPreenchida, [200, lojaPreenchida], [
      400,
      {
        codigo: 'VALIDACAO',
        mensagem: 'Confira os campos informados.',
        detalhes: [{ campo: 'faixasAceite.percentualAmarelo', mensagem: 'Amarelo recusado.' }],
      },
    ]);

    await salvar();

    expect(await within(formulario()).findByRole('alert')).toHaveTextContent(
      'Os alertas da coluna Novo não foram salvos: Confira os campos informados.',
    );
    expect(campoAmarelo()).toHaveAccessibleDescription(expect.stringContaining('Amarelo recusado.'));
    expect(campoAmarelo()).toHaveFocus();
  });
});

describe('TelaLoja: aceite do pedido, estado do envio', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('enquanto envia o botão mostra "Salvando…" e fica travado; depois volta ao normal', async () => {
    await abrirTela(lojaPreenchida, [200, lojaPreenchida], [200, lojaPreenchida]);

    const clique = salvar();

    expect(await within(formulario()).findByRole('button', { name: /Salvando/u })).toBeVisible();
    await clique;
    expect(await within(formulario()).findByRole('button', { name: 'Salvar aceite' })).toBeEnabled();
  });

  it('o "Aceite salvo." some ao mexer num campo e ao enviar de novo', async () => {
    const certa: RespostaSimulada = [200, lojaPreenchida];
    await abrirTela(lojaPreenchida, certa, certa, certa, certa, falhaPrazo, falhaFaixas);
    expect(within(formulario()).queryByText('Aceite salvo.')).toBeNull();

    await salvar();
    await within(formulario()).findByText('Aceite salvo.');
    await trocar(campoPrazo(), '20');
    expect(within(formulario()).queryByText('Aceite salvo.')).toBeNull();

    await salvar();
    await within(formulario()).findByText('Aceite salvo.');
    await salvar();
    await within(formulario()).findByRole('alert');
    expect(within(formulario()).queryByText('Aceite salvo.')).toBeNull();
  });

  it('a mensagem da API sem ponto final ganha o ponto da frase, sem duplicar', async () => {
    await abrirTela(lojaPreenchida, [400, respostaErro('VALIDACAO', 'Sem ponto')], [200, lojaPreenchida]);

    await salvar();

    expect(await within(formulario()).findByRole('alert')).toHaveTextContent('O prazo de aceite não foi salvo: Sem ponto.');
  });
});
