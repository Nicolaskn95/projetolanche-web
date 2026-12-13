import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ConfiguracaoEntrega } from '@/contratos';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { TelaEntrega } from '@/componentes/painel/entrega/tela-entrega';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { arrastarAlcaDoRaio, mapaRenderizado } from '../../../apoio/mapa-falso';
import { chamadaFeita, configurarBaseApi, type RespostaSimulada, simularRespostasApi } from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { configuracaoBairroVazia, configuracaoRaioTresFaixas, pontoLojaDeTeste } from '../../../apoio/entregas';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);

/* Modo de entrega e faixas de distância em /painel/entrega (RF11, modo raio). */

async function abrirTela(configuracao: ConfiguracaoEntrega, ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, { zonas: [] }], [200, configuracao], ...depois);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaEntrega />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('region', { name: 'Modo de entrega' });
  return fetchSimulado;
}

function envio(fetchSimulado: ReturnType<typeof simularRespostasApi>, indice: number) {
  const { url, opcoes } = chamadaFeita(fetchSimulado, indice);
  return {
    caminho: new URL(url).pathname,
    metodo: opcoes.method,
    corpo: opcoes.body === undefined ? undefined : (JSON.parse(String(opcoes.body)) as unknown),
  };
}

const botao = (nome: string) => screen.getByRole('button', { name: nome });
const raio = () => screen.getByLabelText('Raio (km)');
const faixa = (numero: number) => screen.getByRole('listitem', { name: new RegExp(`^Faixa ${numero}`) });

/** A alça do mapa solta em tal distância do ponto da loja. */
async function arrastar(metros: number) {
  await screen.findByTestId('alca-do-raio');
  act(() => arrastarAlcaDoRaio(metros));
}

async function digitarRaio(texto: string) {
  await userEvent.clear(raio());
  if (texto !== '') {
    await userEvent.type(raio(), texto);
  }
}

const erroDeRaioIncompleto = (campos: string[]): RespostaSimulada => [
  422,
  { ...respostaErro('MODO_RAIO_INCOMPLETO', 'Falta configurar o raio.'), detalhes: campos.map((campo) => ({ campo, mensagem: 'Falta.' })) },
];

describe('TelaEntrega: modo de entrega', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra qual modo está ativo; no modo bairro, as faixas ficam guardadas e não aparecem', async () => {
    await abrirTela({ ...configuracaoRaioTresFaixas, modoEntrega: 'bairro' });

    expect(screen.getByRole('radio', { name: /Por bairro/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Por raio/ })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: /Por bairro\s*Ativo/ })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Por raio/ })).not.toHaveAccessibleName(/Ativo/);
    expect(screen.getByRole('form', { name: 'Novo bairro' })).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Faixas de distância' })).toBeNull();
    expect(screen.queryByText(/Tudo pronto/)).toBeNull();
  });

  it('trocar pede confirmação, avisa que o outro modo fica guardado e só então chama o servidor', async () => {
    const fetchSimulado = await abrirTela({ ...configuracaoRaioTresFaixas, modoEntrega: 'bairro' }, [200, configuracaoRaioTresFaixas]);

    await userEvent.click(screen.getByRole('radio', { name: /Por raio/ }));

    const confirmacao = screen.getByRole('group', { name: 'Confirmar troca do modo de entrega' });
    expect(confirmacao).toHaveTextContent('A configuração por bairro (os bairros e as taxas) fica guardada.');
    expect(fetchSimulado).toHaveBeenCalledTimes(3);

    await userEvent.click(within(confirmacao).getByRole('button', { name: 'Confirmar troca' }));

    expect(envio(fetchSimulado, 3)).toEqual({ caminho: '/api/painel/entrega/modo', metodo: 'PUT', corpo: { modoEntrega: 'raio' } });
    expect(await screen.findByRole('form', { name: 'Faixas de distância' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Por raio/ })).toBeChecked();
    expect(screen.queryByRole('form', { name: 'Novo bairro' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'Confirmar troca do modo de entrega' })).toBeNull();
  });

  it('trocar duas vezes seguidas: a segunda confirmação volta com o botão livre', async () => {
    const fetchSimulado = await abrirTela(
      configuracaoBairroVazia,
      [200, configuracaoRaioTresFaixas],
      [200, { ...configuracaoRaioTresFaixas, modoEntrega: 'bairro' }],
    );
    await userEvent.click(screen.getByRole('radio', { name: /Por raio/ }));
    await userEvent.click(botao('Confirmar troca'));
    await screen.findByRole('form', { name: 'Faixas de distância' });

    await userEvent.click(screen.getByRole('radio', { name: /Por bairro/ }));

    expect(botao('Confirmar troca')).toBeEnabled();
    await userEvent.click(botao('Confirmar troca'));
    expect(await screen.findByRole('form', { name: 'Novo bairro' })).toBeInTheDocument();
    expect(fetchSimulado).toHaveBeenCalledTimes(5);
  });

  it('enquanto o servidor responde, o botão mostra "Trocando…" e a troca não pode ser cancelada', async () => {
    const fetchSimulado = await abrirTela(configuracaoBairroVazia);
    let responder: (resposta: Response) => void = () => undefined;
    fetchSimulado.mockImplementationOnce(() => new Promise<Response>((resolve) => (responder = resolve)));
    await userEvent.click(screen.getByRole('radio', { name: /Por raio/ }));

    await userEvent.click(botao('Confirmar troca'));

    expect(screen.getByRole('button', { name: 'Trocando…' })).toBeDisabled();
    expect(botao('Cancelar')).toBeDisabled();
    responder(new Response(JSON.stringify(configuracaoRaioTresFaixas), { status: 200 }));
    expect(await screen.findByRole('form', { name: 'Faixas de distância' })).toBeInTheDocument();
  });

  it('cancelar a troca não chama o servidor', async () => {
    const fetchSimulado = await abrirTela(configuracaoBairroVazia);

    await userEvent.click(screen.getByRole('radio', { name: /Por raio/ }));
    await userEvent.click(botao('Cancelar'));

    expect(screen.queryByRole('group', { name: 'Confirmar troca do modo de entrega' })).toBeNull();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('voltar do raio para o bairro avisa que as faixas ficam guardadas', async () => {
    const fetchSimulado = await abrirTela(configuracaoRaioTresFaixas, [200, { ...configuracaoRaioTresFaixas, modoEntrega: 'bairro' }]);

    await userEvent.click(screen.getByRole('radio', { name: /Por bairro/ }));
    expect(screen.getByRole('group', { name: 'Confirmar troca do modo de entrega' })).toHaveTextContent('A configuração por raio (ponto da loja e faixas) fica guardada.');
    await userEvent.click(botao('Confirmar troca'));

    expect(envio(fetchSimulado, 3).corpo).toEqual({ modoEntrega: 'bairro' });
    expect(await screen.findByRole('form', { name: 'Novo bairro' })).toBeInTheDocument();
  });

  it('MODO_RAIO_INCOMPLETO mostra o que falta com o atalho de cada um e abre as faixas', async () => {
    await abrirTela(configuracaoBairroVazia, erroDeRaioIncompleto(['pontoLoja', 'faixas']));

    await userEvent.click(screen.getByRole('radio', { name: /Por raio/ }));
    await userEvent.click(botao('Confirmar troca'));

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByRole('link', { name: 'Confirme o ponto da loja no mapa' })).toHaveAttribute('href', '/painel/loja#contato-e-endereco');
    expect(within(aviso).getByRole('link', { name: 'Cadastre pelo menos uma faixa' })).toHaveAttribute('href', '#faixas-entrega');
    expect(screen.getByRole('form', { name: 'Faixas de distância' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Por bairro/ })).toBeChecked();
  });

  it('MODO_RAIO_INCOMPLETO só pelas faixas não pede o ponto da loja', async () => {
    await abrirTela({ ...configuracaoBairroVazia, pontoLoja: pontoLojaDeTeste }, erroDeRaioIncompleto(['faixas']));

    await userEvent.click(screen.getByRole('radio', { name: /Por raio/ }));
    await userEvent.click(botao('Confirmar troca'));

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).queryByRole('link', { name: 'Confirme o ponto da loja no mapa' })).toBeNull();
    expect(within(aviso).getByRole('link', { name: 'Cadastre pelo menos uma faixa' })).toBeInTheDocument();
  });

  it('salvar a faixa que faltava tira o aviso e diz que já dá para ligar o raio', async () => {
    const comPonto = { ...configuracaoBairroVazia, pontoLoja: pontoLojaDeTeste };
    await abrirTela(comPonto, erroDeRaioIncompleto(['faixas']), [200, { ...comPonto, faixas: [{ tetoMetros: 2000, taxa: 500 }], raioMetros: 2000 }]);
    await userEvent.click(screen.getByRole('radio', { name: /Por raio/ }));
    await userEvent.click(botao('Confirmar troca'));
    await screen.findByRole('link', { name: 'Cadastre pelo menos uma faixa' });
    expect(screen.queryByText(/Tudo pronto/)).toBeNull();

    await userEvent.type(screen.getByLabelText('Até (km), faixa 1'), '2');
    await userEvent.type(screen.getByLabelText('Valor da entrega, faixa 1'), '500');
    await userEvent.click(botao('Salvar faixas'));
    await userEvent.click(botao('Confirmar e salvar'));

    expect(await screen.findByText('Tudo pronto. Escolha “Por raio” de novo para ligar.')).toBeVisible();
    expect(screen.queryByText('Falta pouco para entregar por raio:')).toBeNull();
  });

  it('MODO_RAIO_INCOMPLETO só pelo ponto da loja não pede faixa', async () => {
    await abrirTela(configuracaoRaioTresFaixas, erroDeRaioIncompleto(['pontoLoja']));

    await userEvent.click(screen.getByRole('radio', { name: /Por bairro/ }));
    await userEvent.click(botao('Confirmar troca'));

    const aviso = await screen.findByRole('alert');
    expect(within(aviso).getByRole('link', { name: 'Confirme o ponto da loja no mapa' })).toBeInTheDocument();
    expect(within(aviso).queryByRole('link', { name: 'Cadastre pelo menos uma faixa' })).toBeNull();
  });

  it('outro erro na troca mostra a mensagem e mantém o modo', async () => {
    await abrirTela(configuracaoBairroVazia, [500, respostaErro('ERRO_INTERNO', 'Falha no servidor.')]);

    await userEvent.click(screen.getByRole('radio', { name: /Por raio/ }));
    await userEvent.click(botao('Confirmar troca'));

    expect(await screen.findByText('Falha no servidor.')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Por bairro/ })).toBeChecked();
  });
});

describe('TelaEntrega: faixas e raio', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('lista as faixas em ordem com o teto inclusivo e mostra o círculo do raio no mapa, com a legenda', async () => {
    await abrirTela(configuracaoRaioTresFaixas);

    expect(within(faixa(1)).getByText('Até 2 km')).toBeInTheDocument();
    expect(within(faixa(2)).getByText('Acima de 2 km até 5 km')).toBeInTheDocument();
    expect(within(faixa(3)).getByText('Acima de 5 km até 8 km')).toBeInTheDocument();
    expect(within(faixa(2)).getByLabelText('Valor da entrega, faixa 2')).toHaveValue('R$ 5,00');
    expect(screen.getByLabelText('Até (km), faixa 1')).toHaveAttribute('name', 'faixas.0.tetoMetros');
    expect(screen.getByLabelText('Valor da entrega, faixa 1')).toHaveAttribute('name', 'faixas.0.taxa');
    expect(raio()).toHaveValue('8');
    expect(raio()).toHaveAccessibleDescription('Mude o raio para ver o que acontece com as faixas antes de salvar.');
    expect(mapaRenderizado.atual?.zoom).toBe(11);
    expect(screen.getByTestId('circulo')).toHaveTextContent('8000');
    expect(screen.getByTestId('pino')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Soltar o pino' })).toBeNull();
    expect(screen.getByText('Referência aproximada: a entrega vale pela distância nas ruas.')).toBeInTheDocument();
  });

  it('sem o ponto da loja, não há mapa: só o atalho para confirmar o ponto', async () => {
    await abrirTela({ ...configuracaoRaioTresFaixas, pontoLoja: null });

    expect(screen.queryByRole('group', { name: 'Mapa do raio de entrega' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Confirme o ponto da loja no mapa' })).toHaveAttribute('href', '/painel/loja#contato-e-endereco');
  });

  it('a última faixa restante não pode ser excluída e diz o motivo', async () => {
    await abrirTela({ ...configuracaoRaioTresFaixas, faixas: [{ tetoMetros: 3000, taxa: 400 }], raioMetros: 3000 });

    const excluir = botao('Excluir faixa 1');
    expect(excluir).toHaveAttribute('aria-disabled', 'true');
    expect(excluir).toHaveAccessibleDescription('A última faixa não pode ser excluída: o raio precisa de pelo menos uma faixa.');
    expect(screen.getByLabelText('Até (km), faixa 1')).toHaveValue('3');
    expect(screen.getByText('A última faixa não pode ser excluída: o raio precisa de pelo menos uma faixa.')).toBeInTheDocument();
    await userEvent.click(excluir);
    expect(faixa(1)).toBeInTheDocument();
  });

  it('exclui uma faixa do meio e mostra o que sobra', async () => {
    await abrirTela(configuracaoRaioTresFaixas);

    await userEvent.click(botao('Excluir faixa 2'));

    expect(screen.queryByRole('listitem', { name: 'Faixa 3' })).toBeNull();
    expect(within(faixa(2)).getByText('Acima de 2 km até 8 km')).toBeInTheDocument();
  });

  it('acrescenta uma faixa e trava no limite de 10', async () => {
    const dez = Array.from({ length: 9 }, (_, i) => ({ tetoMetros: (i + 1) * 1000, taxa: 100 }));
    await abrirTela({ ...configuracaoRaioTresFaixas, faixas: dez, raioMetros: 9000 });

    await userEvent.click(botao('Acrescentar faixa'));
    expect(faixa(10)).toBeInTheDocument();
    expect(botao('Acrescentar faixa')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Limite de 10 faixas.')).toBeInTheDocument();
  });

  it('reduzir o raio mostra a prévia (mantida, ajustada, removida) sem chamar o servidor; voltar devolve a lista', async () => {
    const fetchSimulado = await abrirTela(configuracaoRaioTresFaixas);

    await digitarRaio('3');

    expect(within(faixa(1)).getByText('Mantida')).toBeInTheDocument();
    expect(within(faixa(2)).getByText('Ajustada para 3 km')).toBeInTheDocument();
    expect(within(faixa(3)).getByText('Removida: fica acima do novo raio')).toBeInTheDocument();
    expect(screen.getByTestId('circulo')).toHaveTextContent('3000');
    expect(fetchSimulado).toHaveBeenCalledTimes(3);

    await digitarRaio('8');

    expect(within(faixa(3)).getByLabelText('Valor da entrega, faixa 3')).toHaveValue('R$ 8,00');
    expect(screen.queryByText('Ajustada para 3 km')).toBeNull();
    expect(screen.getByTestId('circulo')).toHaveTextContent('8000');
  });

  it('arrastar a alça do círculo muda o campo, a prévia e o círculo, sem chamar o servidor', async () => {
    const fetchSimulado = await abrirTela(configuracaoRaioTresFaixas);
    await arrastar(3040);

    expect(raio()).toHaveValue('3');
    expect(within(faixa(2)).getByText('Ajustada para 3 km')).toBeInTheDocument();
    expect(within(faixa(3)).getByText('Removida: fica acima do novo raio')).toBeInTheDocument();
    expect(screen.getByTestId('circulo')).toHaveTextContent('3000');
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('digitar no campo move o círculo e voltar o raio ao original, arrastando, não perde faixa', async () => {
    await abrirTela(configuracaoRaioTresFaixas);

    await digitarRaio('3');
    expect(screen.getByTestId('circulo')).toHaveTextContent('3000');
    await arrastar(8000);

    expect(raio()).toHaveValue('8');
    expect(within(faixa(3)).getByLabelText('Valor da entrega, faixa 3')).toHaveValue('R$ 8,00');
    expect(screen.queryByText('Ajustada para 3 km')).toBeNull();
  });

  it.each([
    [10, '0,1', '100'],
    [90_000, '50', '50000'],
  ])('arrastar a alça até %i m respeita os limites do campo (%s km)', async (metros, campo, circulo) => {
    await abrirTela(configuracaoRaioTresFaixas);

    await arrastar(metros);

    expect(raio()).toHaveValue(campo);
    expect(screen.getByTestId('circulo')).toHaveTextContent(circulo);
  });

  it('Salvar depois de arrastar pergunta com o resumo e só então envia', async () => {
    const fetchSimulado = await abrirTela(configuracaoRaioTresFaixas);
    await arrastar(3000);

    await userEvent.click(botao('Salvar faixas'));

    expect(screen.getByRole('group', { name: 'Confirmar alteração das faixas' })).toBeInTheDocument();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('aumentar o raio estende a última faixa mantendo o valor', async () => {
    await abrirTela(configuracaoRaioTresFaixas);

    await digitarRaio('12,5');

    expect(within(faixa(3)).getByText('Ajustada para 12,5 km')).toBeInTheDocument();
    expect(within(faixa(3)).getByLabelText('Valor da entrega, faixa 3')).toHaveValue('R$ 8,00');
    expect(screen.getByTestId('circulo')).toHaveTextContent('12500');
  });

  it('raio inválido mostra o motivo e deixa a lista como estava', async () => {
    await abrirTela(configuracaoRaioTresFaixas);

    await digitarRaio('abc');

    expect(screen.getByText('Informe o raio de 0,1 a 50 km, com no máximo uma casa decimal.')).toBeInTheDocument();
    expect(screen.getByTestId('circulo')).toHaveTextContent('8000');
  });

  it('Salvar pergunta com o resumo e só então envia a lista igual à prévia', async () => {
    const salvo: ConfiguracaoEntrega = {
      ...configuracaoRaioTresFaixas,
      faixas: [
        { tetoMetros: 2000, taxa: 300 },
        { tetoMetros: 3000, taxa: 500 },
      ],
      raioMetros: 3000,
    };
    const fetchSimulado = await abrirTela(configuracaoRaioTresFaixas, [200, salvo]);
    await digitarRaio('3');

    await userEvent.click(botao('Salvar faixas'));

    const confirmacao = screen.getByRole('group', { name: 'Confirmar alteração das faixas' });
    expect(confirmacao).toHaveTextContent('1 faixa mantida, 1 ajustada para 3 km, 1 removida');
    expect(fetchSimulado).toHaveBeenCalledTimes(3);

    await userEvent.click(within(confirmacao).getByRole('button', { name: 'Confirmar e salvar' }));

    expect(envio(fetchSimulado, 3)).toEqual({
      caminho: '/api/painel/entrega/faixas',
      metodo: 'PUT',
      corpo: { faixas: salvo.faixas },
    });
    expect(await screen.findByText('Faixas de distância salvas.')).toHaveAttribute('role', 'status');
    expect(screen.queryByRole('group', { name: 'Confirmar alteração das faixas' })).toBeNull();
    expect(screen.queryByRole('listitem', { name: 'Faixa 3' })).toBeNull();
    expect(raio()).toHaveValue('3');
  });

  it('"Voltar" na confirmação não envia nada', async () => {
    const fetchSimulado = await abrirTela(configuracaoRaioTresFaixas);
    await digitarRaio('3');
    await userEvent.click(botao('Salvar faixas'));

    await userEvent.click(botao('Voltar'));

    expect(screen.queryByRole('group', { name: 'Confirmar alteração das faixas' })).toBeNull();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('depois de aumentar o raio, mudar o valor da faixa estendida entra no que é enviado', async () => {
    const fetchSimulado = await abrirTela(configuracaoRaioTresFaixas, [200, configuracaoRaioTresFaixas]);
    await digitarRaio('10');

    await userEvent.clear(within(faixa(3)).getByLabelText('Valor da entrega, faixa 3'));
    await userEvent.type(within(faixa(3)).getByLabelText('Valor da entrega, faixa 3'), '900');
    await userEvent.click(botao('Salvar faixas'));
    expect(screen.getByRole('group', { name: 'Confirmar alteração das faixas' })).toHaveTextContent('2 faixas mantidas, 1 ajustada');
    await userEvent.click(botao('Confirmar e salvar'));

    expect(envio(fetchSimulado, 3).corpo).toEqual({
      faixas: [
        { tetoMetros: 2000, taxa: 300 },
        { tetoMetros: 5000, taxa: 500 },
        { tetoMetros: 10000, taxa: 900 },
      ],
    });
  });

  it('o resumo conta a faixa acrescentada', async () => {
    await abrirTela(configuracaoRaioTresFaixas);

    await userEvent.click(botao('Acrescentar faixa'));
    await userEvent.type(screen.getByLabelText('Até (km), faixa 4'), '9');
    await userEvent.type(screen.getByLabelText('Valor da entrega, faixa 4'), '1000');
    await userEvent.click(botao('Salvar faixas'));

    expect(screen.getByRole('group', { name: 'Confirmar alteração das faixas' })).toHaveTextContent('3 faixas mantidas, 1 adicionada');
  });

  it('sem mudança não pergunta nada', async () => {
    const fetchSimulado = await abrirTela(configuracaoRaioTresFaixas);

    await userEvent.click(botao('Salvar faixas'));

    expect(screen.getByText('Nada mudou nas faixas.')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Confirmar alteração das faixas' })).toBeNull();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('faixa com campo em branco mostra o motivo no campo e não envia', async () => {
    const fetchSimulado = await abrirTela(configuracaoRaioTresFaixas);
    await userEvent.click(botao('Acrescentar faixa'));

    await userEvent.click(botao('Salvar faixas'));

    expect(screen.getByText('Informe a distância em km, de 0,1 a 50, com no máximo uma casa decimal.')).toBeInTheDocument();
    expect(screen.getByText('Informe o valor da entrega; zero é entrega grátis.')).toBeInTheDocument();
    expect(raio()).toBeDisabled();
    expect(raio()).toHaveAccessibleDescription('Corrija as faixas para mudar o raio.');
    expect(mapaRenderizado.atual?.zoom).toBe(14);
    expect(mapaRenderizado.atual?.circuloMetros).toBeUndefined();
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('sem nenhuma faixa guardada, abre com uma faixa em branco para preencher', async () => {
    await abrirTela({ ...configuracaoBairroVazia, pontoLoja: pontoLojaDeTeste }, erroDeRaioIncompleto(['faixas']));
    await userEvent.click(screen.getByRole('radio', { name: /Por raio/ }));
    await userEvent.click(botao('Confirmar troca'));

    await screen.findByRole('form', { name: 'Faixas de distância' });

    expect(screen.getByLabelText('Até (km), faixa 1')).toHaveValue('');
    expect(within(faixa(1)).getByText('Faixa 1')).toBeInTheDocument();
    expect(screen.queryByRole('listitem', { name: 'Faixa 2' })).toBeNull();
  });

  it('salvar duas vezes seguidas: mostra "Salvando…" enquanto espera e a segunda confirmação volta livre', async () => {
    const fetchSimulado = await abrirTela(configuracaoRaioTresFaixas);
    let responder: (resposta: Response) => void = () => undefined;
    fetchSimulado.mockImplementationOnce(() => new Promise<Response>((resolve) => (responder = resolve)));
    await digitarRaio('3');
    await userEvent.click(botao('Salvar faixas'));

    await userEvent.click(botao('Confirmar e salvar'));

    expect(screen.getByRole('button', { name: 'Salvando…' })).toBeDisabled();
    expect(botao('Voltar')).toBeDisabled();
    const tres = { ...configuracaoRaioTresFaixas, faixas: configuracaoRaioTresFaixas.faixas.slice(0, 2), raioMetros: 5000 };
    responder(new Response(JSON.stringify(tres), { status: 200 }));
    await screen.findByText('Faixas de distância salvas.');

    await userEvent.type(raio(), '{Backspace}1');
    await userEvent.click(botao('Salvar faixas'));

    expect(botao('Confirmar e salvar')).toBeEnabled();
  });

  it('faixas fora de ordem são recusadas no navegador, pelo contrato', async () => {
    const fetchSimulado = await abrirTela(configuracaoRaioTresFaixas);
    await userEvent.clear(screen.getByLabelText('Até (km), faixa 2'));
    await userEvent.type(screen.getByLabelText('Até (km), faixa 2'), '1');

    await userEvent.click(botao('Salvar faixas'));

    expect(await screen.findByRole('alert')).toHaveTextContent('As faixas devem estar em ordem crescente de distância, sem distância repetida.');
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });

  it('VALIDACAO do servidor aponta a faixa pelo campo', async () => {
    const aviso = { ...respostaErro('VALIDACAO', 'Dados inválidos.'), detalhes: [{ campo: 'faixas.1.tetoMetros', mensagem: 'Teto repetido.' }] };
    await abrirTela(configuracaoRaioTresFaixas, [400, aviso]);
    await digitarRaio('3');
    await userEvent.click(botao('Salvar faixas'));

    await userEvent.click(botao('Confirmar e salvar'));

    await waitFor(() => expect(screen.getByLabelText('Até (km), faixa 2')).toHaveAccessibleDescription('Teto repetido.'));
    expect(screen.getByText('Dados inválidos.')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Confirmar alteração das faixas' })).toBeNull();
  });

  it('falha de rede ao salvar mostra o aviso e mantém o rascunho', async () => {
    await abrirTela(configuracaoRaioTresFaixas, 'falha-de-rede');
    await digitarRaio('3');
    await userEvent.click(botao('Salvar faixas'));

    await userEvent.click(botao('Confirmar e salvar'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível concluir agora.');
    expect(within(faixa(2)).getByText('Ajustada para 3 km')).toBeInTheDocument();
  });
});
