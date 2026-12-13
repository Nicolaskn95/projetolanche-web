import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { LojaPainel } from '@/contratos';

import { configurarBaseApi, type RespostaSimulada } from '../../../apoio/api';
import { respostaErro } from '../../../apoio/autenticacao';
import { lojaPreenchida } from '../../../apoio/lojas';
import { abrirTelaLoja, barra, envio, esperarSalvo, salvarAlteracoes, trocarTexto } from '../../../apoio/tela-loja';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Tela Loja: cartão "Aceite do pedido" (R4-1): prazo de aceite (RF37) e faixas da coluna Novo (item 14), cada um com a sua rota, só quando muda (R6-11). */

const abrirTela = (loja: LojaPainel, ...depois: RespostaSimulada[]) => abrirTelaLoja('Pedidos', loja, ...depois);

const formulario = () => screen.getByRole('region', { name: 'Aceite do pedido' });
const campoPrazo = () => within(formulario()).getByLabelText('Prazo de aceite (minutos)');
const campoAmarelo = () => within(formulario()).getByLabelText('Início do amarelo (%)');
const campoVermelho = () => within(formulario()).getByLabelText('Início do vermelho (%)');

const trocar = trocarTexto;
const salvar = salvarAlteracoes;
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

  it('mudado só o prazo, chama só a rota do prazo', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, { ...lojaPreenchida, prazoAceiteMinutos: 30 }]);

    await trocar(campoPrazo(), '30');
    await salvar();

    await esperarSalvo();
    expect(envio(fetchSimulado, 2)).toEqual({ caminho: '/prazo-aceite', metodo: 'PUT', corpo: { prazoAceiteMinutos: 30 } });
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
    expect(campoPrazo()).toHaveValue('30');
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
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, lojaPreenchida]);

    await trocar(campoPrazo(), texto);
    await salvar();

    await esperarSalvo();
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
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, salva]);

    await trocar(campoAmarelo(), '10');
    await trocar(campoVermelho(), '99');
    await salvar();

    await esperarSalvo();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
    expect(envio(fetchSimulado, 2)).toEqual({
      caminho: '/faixas-aceite',
      metodo: 'PUT',
      corpo: { faixasAceite: { percentualAmarelo: 10, percentualVermelho: 99 } },
    });
  });

  it.each([['0', '1'], ['0', '99']])('aceita o limite %s e %s', async (amarelo, vermelho) => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, lojaPreenchida]);

    await trocar(campoAmarelo(), amarelo);
    await trocar(campoVermelho(), vermelho);
    await salvar();

    await esperarSalvo();
    expect(envio(fetchSimulado, 2).corpo).toEqual({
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

describe('TelaLoja: aceite do pedido, falhas', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  async function mudarOsDois() {
    await trocar(campoPrazo(), '30');
    await trocar(campoAmarelo(), '10');
  }
  const PRAZO_SALVO = { ...lojaPreenchida, prazoAceiteMinutos: 30 };
  const ALERTAS_SALVOS = { ...lojaPreenchida, faixasAceite: { percentualAmarelo: 10, percentualVermelho: 40 } };

  it('mudados os dois, chama as duas rotas, e cada resposta só vale para a parte dela', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, PRAZO_SALVO], [200, ALERTAS_SALVOS]);

    await mudarOsDois();
    await salvar();

    await esperarSalvo();
    expect([2, 3].map((indice) => envio(fetchSimulado, indice).caminho)).toEqual(['/prazo-aceite', '/faixas-aceite']);
    expect(campoPrazo()).toHaveValue('30');
    expect(campoAmarelo()).toHaveValue('10');
    expect(barra()).toBeNull();
  });

  it('só o prazo falha: diz qual não foi salvo, os alertas ficam salvos e o prazo digitado continua na tela', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida, falhaPrazo, [200, ALERTAS_SALVOS], [200, PRAZO_SALVO]);

    await mudarOsDois();
    await salvar();

    expect(await screen.findByRole('alert')).toHaveTextContent(/^Prazo de aceite: Prazo recusado\.$/u);
    expect(screen.queryByText('Alterações salvas.')).toBeNull();
    expect(campoPrazo()).toHaveValue('30');
    await salvar();
    await esperarSalvo();
    expect(envio(fetchSimulado, 4).caminho).toBe('/prazo-aceite');
    expect(fetchSimulado).toHaveBeenCalledTimes(5);
  });

  it('as duas falham: a mensagem diz as duas', async () => {
    await abrirTela(lojaPreenchida, falhaPrazo, falhaFaixas);

    await mudarOsDois();
    await salvar();

    expect(await screen.findByRole('alert')).toHaveTextContent('Prazo de aceite: Prazo recusado. Alertas da coluna Novo: Alertas recusados.');
  });

  it('a mesma falha nas duas aparece uma vez, com o nome das partes', async () => {
    await abrirTela(lojaPreenchida, falhaPrazo, falhaPrazo);

    await mudarOsDois();
    await salvar();

    expect(await screen.findByRole('alert')).toHaveTextContent(/^Prazo de aceite, Alertas da coluna Novo: Prazo recusado\.$/u);
  });

  it('erro de campo vindo da API vai para o campo certo', async () => {
    await abrirTela(lojaPreenchida, [
      400,
      {
        codigo: 'VALIDACAO',
        mensagem: 'Confira os campos informados.',
        detalhes: [{ campo: 'faixasAceite.percentualAmarelo', mensagem: 'Amarelo recusado.' }],
      },
    ]);

    await trocar(campoVermelho(), '50');
    await salvar();

    expect(await screen.findByRole('alert')).toHaveTextContent('Alertas da coluna Novo: Confira os campos informados.');
    expect(campoAmarelo()).toHaveAccessibleDescription(expect.stringContaining('Amarelo recusado.'));
    expect(campoAmarelo()).toHaveFocus();
  });

  it('corrigir o prazo tira o erro dele e mantém o dos alertas', async () => {
    await abrirTela(lojaPreenchida);
    await trocar(campoPrazo(), '4');
    await trocar(campoAmarelo(), '');
    await salvar();

    await trocar(campoPrazo(), '10');

    expect(campoPrazo()).not.toHaveAccessibleDescription(expect.stringContaining('pelo menos'));
    expect(campoAmarelo()).toHaveAccessibleDescription(expect.stringContaining('Preencha o percentual.'));
  });
});
