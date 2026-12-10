import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import imageCompression from 'browser-image-compression';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ESTILOS_CABECALHO, type LojaPainel, PADROES_FUNDO } from '@/contratos';
import { TelaAparencia } from '@/componentes/painel/aparencia/tela-aparencia';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import {
  chamadaFeita,
  configurarBaseApi,
  type RespostaSimulada,
  simularRespostasApi,
} from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { simularCanvasRecorte, simularLeituraImagem } from '../../../apoio/imagem';
import { lojaPreenchida } from '../../../apoio/lojas';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);
vi.mock('browser-image-compression', () => ({ default: vi.fn() }));

const URL_LOGO = 'http://imagens.teste/projetolanche/loja/logo/a.webp';
const lojaComLogo: LojaPainel = { ...lojaPreenchida, logoUrl: URL_LOGO };

/** Abre a tela com a sessão renovada e a loja dada; as respostas seguintes vêm depois. */
async function abrirTela(loja: LojaPainel, ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, loja], ...depois);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaAparencia />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('form', { name: 'Cor principal' });
  return fetchSimulado;
}

const formularioCor = () => screen.getByRole('form', { name: 'Cor principal' });
const formularioLogo = () => screen.getByRole('form', { name: 'Logo' });
const previa = () => screen.getByRole('region', { name: 'Prévia do cardápio' });
const campoHex = () => within(formularioCor()).getByLabelText('Código da cor');

async function digitarCor(cor: string) {
  await userEvent.clear(campoHex());
  await userEvent.type(campoHex(), cor);
}

function imagem(nome: string, tipo: string, tamanho = 10) {
  return new File([new Uint8Array(tamanho)], nome, { type: tipo });
}

const imagemComprimida = imagem('saida', 'image/webp', 3);

function simularCompressao() {
  simularLeituraImagem(1600, 1200);
  vi.mocked(imageCompression).mockResolvedValue(imagemComprimida);
}

async function escolherImagem(arquivo: File) {
  await userEvent.upload(within(formularioLogo()).getByLabelText('Imagem do logo'), arquivo);
}

const enviarLogoBotao = () => within(formularioLogo()).getByRole('button', { name: 'Enviar logo' });

describe('TelaAparencia: cor principal', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('mostra a cor da loja e aplica as variáveis do tema só na prévia', async () => {
    await abrirTela({ ...lojaPreenchida, corPrincipal: '#1E3A8A' });

    expect(campoHex()).toHaveValue('#1E3A8A');
    // O código da cor não é palavra: sem sublinhado de ortografia nem sugestão de preenchimento.
    expect(campoHex()).toHaveAttribute('spellcheck', 'false');
    expect(campoHex()).toHaveAttribute('autocomplete', 'off');
    expect(previa()).toHaveStyle({
      '--cor-principal': '#1E3A8A',
      '--cor-principal-contraste': '#ffffff',
    });
    expect(document.documentElement.style.getPropertyValue('--cor-principal')).toBe('');
    expect(screen.getByRole('navigation', { name: 'Painel' }).closest('[style]')).toBeNull();
  });

  it('a prévia acompanha a cor digitada, com o texto de contraste', async () => {
    await abrirTela(lojaPreenchida);

    await digitarCor('#FFD600');

    expect(previa()).toHaveStyle({
      '--cor-principal': '#FFD600',
      '--cor-principal-contraste': '#000000',
    });
  });

  it('o seletor de cor troca o código e a prévia', async () => {
    await abrirTela(lojaPreenchida);
    const seletor = within(formularioCor()).getByLabelText('Escolher no seletor');

    // O seletor nativo não é digitável: o navegador dispara a mudança com a cor escolhida.
    fireEvent.input(seletor, { target: { value: '#22aa55' } });

    expect(campoHex()).toHaveValue('#22aa55');
    expect(previa()).toHaveStyle({ '--cor-principal': '#22aa55' });
  });

  it('cor incompleta mantém a prévia na última cor válida', async () => {
    await abrirTela({ ...lojaPreenchida, corPrincipal: '#1E3A8A' });

    await digitarCor('#12');

    expect(previa()).toHaveStyle({ '--cor-principal': '#1E3A8A' });
  });

  it('não mostra a confirmação de cor salva antes de salvar', async () => {
    await abrirTela(lojaPreenchida);

    expect(within(formularioCor()).queryByText('Cor salva.')).toBeNull();
  });

  it('recusa no formulário a cor fora do formato, sem chamar a API', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida);

    await digitarCor('azul');
    await userEvent.click(within(formularioCor()).getByRole('button', { name: 'Salvar cor' }));

    expect(campoHex()).toHaveAccessibleDescription(expect.stringContaining('Cor inválida. Use o formato #RRGGBB.'));
    expect(campoHex()).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('salva a cor e confirma', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [
      200,
      { ...lojaPreenchida, corPrincipal: '#FFD600' },
    ]);

    await digitarCor(' #FFD600 ');
    await userEvent.click(within(formularioCor()).getByRole('button', { name: 'Salvar cor' }));

    expect(await within(formularioCor()).findByText('Cor salva.')).toBeInTheDocument();
    const { url, opcoes } = chamadaFeita(fetchSimulado, 2);
    expect(new URL(url).pathname).toBe('/api/painel/loja/cor-principal');
    expect(JSON.parse(String(opcoes.body))).toEqual({ corPrincipal: '#FFD600' });
  });

  it('mostra o erro de validação da API no campo da cor', async () => {
    await abrirTela(lojaPreenchida, [
      400,
      {
        ...respostaErro('VALIDACAO', 'Confira os campos informados.'),
        detalhes: [{ campo: 'corPrincipal', mensagem: 'Cor recusada pela API.' }],
      },
    ]);

    await digitarCor('#FFD600');
    await userEvent.click(within(formularioCor()).getByRole('button', { name: 'Salvar cor' }));

    expect(await within(formularioCor()).findByRole('alert')).toHaveTextContent(
      'Confira os campos informados.',
    );
    expect(campoHex()).toHaveAccessibleDescription(expect.stringContaining('Cor recusada pela API.'));
  });

  it('mudar a cor depois de salvar tira a confirmação', async () => {
    await abrirTela(lojaPreenchida, [200, lojaPreenchida]);

    await userEvent.click(within(formularioCor()).getByRole('button', { name: 'Salvar cor' }));
    await within(formularioCor()).findByText('Cor salva.');
    await userEvent.type(campoHex(), 'A');

    expect(within(formularioCor()).queryByText('Cor salva.')).toBeNull();
  });
});

describe('TelaAparencia: estilo do cabeçalho e capa (RF36)', () => {
  beforeEach(() => {
    configurarBaseApi();
    simularCompressao();
  });

  const URL_CAPA = 'http://imagens.teste/projetolanche/loja/capa/a.webp';
  const lojaComCapa: LojaPainel = { ...lojaPreenchida, capaUrl: URL_CAPA };
  const grupo = () => screen.getByRole('radiogroup', { name: 'Estilo do cabeçalho' });
  const opcao = (rotulo: string) => within(grupo()).getByRole('radio', { name: rotulo });
  const formularioCapa = () => screen.getByRole('form', { name: 'Foto de capa' });
  const cabecalhoPrevia = () => previa().querySelector('header')!;

  it('oferece os cinco estilos, marca o da loja e a prévia mostra o estilo salvo', async () => {
    await abrirTela({ ...lojaPreenchida, estiloCabecalho: 'cartao' });

    expect(within(grupo()).getAllByRole('radio').map((r) => r.getAttribute('value'))).toEqual(ESTILOS_CABECALHO);
    expect(opcao('Cartão flutuante')).toBeChecked();
    expect(cabecalhoPrevia()).toHaveAttribute('data-estilo-cabecalho', 'cartao');
  });

  it('a prévia acompanha a escolha antes de salvar, sem chamar a API', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida);

    await userEvent.click(opcao('Compacto fixo'));

    expect(cabecalhoPrevia()).toHaveAttribute('data-estilo-cabecalho', 'compacto');
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('salva o estilo escolhido e confirma', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, { ...lojaPreenchida, estiloCabecalho: 'parallax' }]);

    await userEvent.click(opcao('Hero com parallax'));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar estilo' }));

    expect(await screen.findByText('Estilo salvo.')).toBeInTheDocument();
    const { url, opcoes } = chamadaFeita(fetchSimulado, 2);
    expect(new URL(url).pathname).toBe('/api/painel/loja/estilo-cabecalho');
    expect(opcoes.method).toBe('PUT');
    expect(JSON.parse(String(opcoes.body))).toEqual({ estiloCabecalho: 'parallax' });
  });

  it('mostra o erro da API sem perder a escolha', async () => {
    await abrirTela(lojaPreenchida, [403, respostaErro('ACESSO_NEGADO', 'Sem permissão.')]);

    await userEvent.click(opcao('Capa com logo'));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar estilo' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Sem permissão.');
    expect(opcao('Capa com logo')).toBeChecked();
  });

  it('sem capa mostra o estado vazio com ícone de foto, sem o botão de remover', async () => {
    await abrirTela(lojaPreenchida);

    expect(within(formularioCapa()).getByText('Sua loja ainda não tem foto de capa.')).toBeInTheDocument();
    expect(within(formularioCapa()).getByText('Sem foto')).toBeInTheDocument();
    expect(formularioCapa().querySelector('svg')).not.toBeNull();
    expect(within(formularioCapa()).queryByRole('button', { name: 'Remover capa' })).toBeNull();
  });

  it('com capa mostra a foto no formulário e na prévia dos estilos com foto', async () => {
    await abrirTela({ ...lojaComCapa, estiloCabecalho: 'capa' });

    expect(within(formularioCapa()).getByRole('img', { name: 'Capa atual' })).toHaveAttribute('src', URL_CAPA);
    expect(within(formularioCapa()).queryByText('Sem foto')).toBeNull();
    expect(cabecalhoPrevia().querySelector(`img[src="${URL_CAPA}"]`)).not.toBeNull();
  });

  it('comprime e envia a capa, e a prévia passa a mostrá-la', async () => {
    const fetchSimulado = await abrirTela({ ...lojaPreenchida, estiloCabecalho: 'capa' }, [200, { ...lojaComCapa, estiloCabecalho: 'capa' }]);

    simularLeituraImagem(3200, 2400);
    const original = imagem('capa.jpg', 'image/jpeg');
    await userEvent.upload(within(formularioCapa()).getByLabelText('Imagem da capa'), original);
    expect(screen.queryByRole('dialog')).toBeNull();
    await userEvent.click(within(formularioCapa()).getByRole('button', { name: 'Enviar capa' }));

    expect(await within(formularioCapa()).findByText('Capa enviada.')).toBeInTheDocument();
    expect(imageCompression).toHaveBeenCalledWith(
      original,
      expect.objectContaining({ fileType: 'image/webp', maxWidthOrHeight: 1600 }),
    );
    const { url, opcoes } = chamadaFeita(fetchSimulado, 2);
    expect(new URL(url).pathname).toBe('/api/painel/loja/capa');
    expect(opcoes.method).toBe('PUT');
    expect(((opcoes.body as FormData).get('arquivo') as File).name).toBe('capa.webp');
    expect(cabecalhoPrevia().querySelector(`img[src="${URL_CAPA}"]`)).not.toBeNull();
  });

  it('remover a capa volta ao estado sem capa', async () => {
    const fetchSimulado = await abrirTela({ ...lojaComCapa, estiloCabecalho: 'capa' }, [204]);

    await userEvent.click(within(formularioCapa()).getByRole('button', { name: 'Remover capa' }));

    expect(await within(formularioCapa()).findByText('Capa removida.')).toBeInTheDocument();
    expect(within(formularioCapa()).getByText('Sua loja ainda não tem foto de capa.')).toBeInTheDocument();
    expect(cabecalhoPrevia().querySelector('img[src*="capa"]')).toBeNull();
    const { url, opcoes } = chamadaFeita(fetchSimulado, 2);
    expect(new URL(url).pathname).toBe('/api/painel/loja/capa');
    expect(opcoes.method).toBe('DELETE');
  });
});

describe('TelaAparencia: logo', () => {
  beforeEach(() => {
    configurarBaseApi();
    simularCompressao();
    simularCanvasRecorte();
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:logo-previa');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
  });

  async function confirmarRecorte() {
    const dialogo = await screen.findByRole('dialog', { name: 'Recortar logo' });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Usar recorte' }));
  }

  it('sem logo mostra o estado vazio com ícone de foto, sem o botão de remover', async () => {
    await abrirTela(lojaPreenchida);

    expect(within(formularioLogo()).getByText('Sua loja ainda não tem logo.')).toBeInTheDocument();
    expect(within(formularioLogo()).getByText('Sem foto')).toBeInTheDocument();
    expect(formularioLogo().querySelector('svg')).not.toBeNull();
    expect(within(formularioLogo()).queryByRole('button', { name: 'Remover logo' })).toBeNull();
    expect(within(previa()).queryByRole('img')).toBeNull();
    expect(within(previa()).getByText('L')).toBeInTheDocument();
  });

  it('com logo mostra a imagem no formulário e na prévia', async () => {
    await abrirTela(lojaComLogo);

    expect(within(formularioLogo()).getByRole('img', { name: 'Logo atual' })).toHaveAttribute(
      'src',
      URL_LOGO,
    );
    expect(within(formularioLogo()).queryByText('Sem foto')).toBeNull();
    expect(within(previa()).getByRole('img', { name: 'Logo de Lanche do Zé' })).toHaveAttribute(
      'src',
      URL_LOGO,
    );
  });

  it('o campo aceita só JPEG, PNG e WebP', async () => {
    await abrirTela(lojaPreenchida);

    expect(within(formularioLogo()).getByLabelText('Imagem do logo')).toHaveAttribute(
      'accept',
      'image/jpeg,image/png,image/webp',
    );
  });

  it('abre o recorte ao escolher o logo, comprime o arquivo recortado e envia no campo do contrato', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, lojaComLogo]);

    const original = imagem('foto.jpg', 'image/jpeg');
    await escolherImagem(original);
    await confirmarRecorte();

    expect(await within(formularioLogo()).findByText('Logo enviado.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:logo-previa');
    expect(imageCompression).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'foto.jpg', type: 'image/png' }),
      expect.objectContaining({ fileType: 'image/webp', maxWidthOrHeight: 800 }),
    );
    expect(vi.mocked(imageCompression).mock.calls[0][0]).not.toBe(original);
    const { url, opcoes } = chamadaFeita(fetchSimulado, 2);
    expect(new URL(url).pathname).toBe('/api/painel/loja/logo');
    const enviado = (opcoes.body as FormData).get('arquivo') as File;
    expect(enviado.name).toBe('foto.webp');
    expect(enviado.size).toBe(imagemComprimida.size);
    expect(within(previa()).getByRole('img', { name: 'Logo de Lanche do Zé' })).toHaveAttribute(
      'src',
      URL_LOGO,
    );
    expect(within(formularioLogo()).getByLabelText('Imagem do logo')).toHaveValue('');
  });

  it('cancelar o recorte do logo fecha o diálogo, limpa o campo e não comprime nem envia', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida);

    await escolherImagem(imagem('foto.jpg', 'image/jpeg'));
    const dialogo = await screen.findByRole('dialog', { name: 'Recortar logo' });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:logo-previa');
    const campoLogo = within(formularioLogo()).getByLabelText('Imagem do logo');
    expect(campoLogo).toHaveValue('');
    expect(campoLogo).toHaveFocus();
    expect(imageCompression).not.toHaveBeenCalled();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('enviar sem escolher a imagem pede a imagem, sem chamar a API', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida);

    await userEvent.click(enviarLogoBotao());

    expect(within(formularioLogo()).getByRole('alert')).toHaveTextContent('Escolha uma imagem.');
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('recusa no navegador o formato não aceito, sem abrir recorte, comprimir nem enviar', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida);

    await userEvent.upload(within(formularioLogo()).getByLabelText('Imagem do logo'), imagem('a.gif', 'image/gif'), {
      applyAccept: false,
    });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(within(formularioLogo()).getByRole('alert')).toHaveTextContent(
      'Use uma imagem JPEG, PNG ou WebP.',
    );
    expect(imageCompression).not.toHaveBeenCalled();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it.each([
    [413, 'IMAGEM_MUITO_GRANDE', 'A imagem passa do tamanho máximo.'],
    [415, 'FORMATO_IMAGEM_INVALIDO', 'Formato de imagem não aceito.'],
  ] as const)('mostra a mensagem da API no erro %i %s', async (status, codigo, mensagem) => {
    await abrirTela(lojaPreenchida, [status, respostaErro(codigo, mensagem)]);

    await escolherImagem(imagem('foto.png', 'image/png'));
    await confirmarRecorte();

    expect(await within(formularioLogo()).findByRole('alert')).toHaveTextContent(mensagem);
    expect(enviarLogoBotao()).toBeEnabled();
  });

  it('imagem que o navegador não consegue ler antes do recorte mostra o aviso, sem abrir recorte nem enviar', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida);
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('imagem corrompida')));

    await escolherImagem(imagem('foto.png', 'image/png'));

    expect(await within(formularioLogo()).findByRole('alert')).toHaveTextContent(
      'Não foi possível ler esta imagem. Escolha outra.',
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('imagem que o navegador não consegue comprimir depois do recorte mostra o aviso, sem enviar', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida);
    vi.mocked(imageCompression).mockRejectedValue(new Error('imagem corrompida'));

    await escolherImagem(imagem('foto.png', 'image/png'));
    await confirmarRecorte();

    expect(await within(formularioLogo()).findByRole('alert')).toHaveTextContent(
      'Não foi possível ler esta imagem. Escolha outra.',
    );
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('remover o logo volta ao estado sem logo', async () => {
    const fetchSimulado = await abrirTela(lojaComLogo, [204]);

    await userEvent.click(within(formularioLogo()).getByRole('button', { name: 'Remover logo' }));

    expect(await within(formularioLogo()).findByText('Logo removido.')).toBeInTheDocument();
    expect(within(formularioLogo()).getByText('Sua loja ainda não tem logo.')).toBeInTheDocument();
    expect(within(previa()).queryByRole('img')).toBeNull();
    const { url, opcoes } = chamadaFeita(fetchSimulado, 2);
    expect(new URL(url).pathname).toBe('/api/painel/loja/logo');
    expect(opcoes.method).toBe('DELETE');
  });

  it('enquanto remove, trava o envio e a escolha de outra imagem', async () => {
    let responder: (resposta: Response) => void = () => undefined;
    simularRespostasApi([200, sessaoLojista], [200, lojaComLogo]);
    const fetchPrimeiras = vi.mocked(fetch);
    render(
      <ProvedorSessao>
        <CascaPainel>
          <TelaAparencia />
        </CascaPainel>
      </ProvedorSessao>,
    );
    await screen.findByRole('form', { name: 'Logo' });
    fetchPrimeiras.mockImplementationOnce(
      () => new Promise<Response>((resolver) => (responder = resolver)),
    );

    await userEvent.click(within(formularioLogo()).getByRole('button', { name: 'Remover logo' }));

    expect(within(formularioLogo()).getByRole('button', { name: 'Removendo…' })).toBeDisabled();
    expect(enviarLogoBotao()).toBeDisabled();
    expect(within(formularioLogo()).getByLabelText('Imagem do logo')).toBeDisabled();
    responder(new Response(null, { status: 204 }));
    expect(await within(formularioLogo()).findByText('Logo removido.')).toBeInTheDocument();
    expect(enviarLogoBotao()).toBeEnabled();
  });

  it('falha ao remover mantém o logo e mostra a mensagem', async () => {
    await abrirTela(lojaComLogo, [403, respostaErro('ACESSO_NEGADO', 'Sem permissão.')]);

    await userEvent.click(within(formularioLogo()).getByRole('button', { name: 'Remover logo' }));

    expect(await within(formularioLogo()).findByRole('alert')).toHaveTextContent('Sem permissão.');
    expect(within(formularioLogo()).getByRole('img', { name: 'Logo atual' })).toBeInTheDocument();
  });
});

describe('TelaAparencia: padrão de fundo (RF35)', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  const grupo = () => screen.getByRole('radiogroup', { name: 'Padrão de fundo' });
  const opcao = (rotulo: string) => within(grupo()).getByRole('radio', { name: rotulo });
  const salvarPadrao = () => screen.getByRole('button', { name: 'Salvar padrão' });

  it('oferece os oito padrões e marca o da loja', async () => {
    await abrirTela({ ...lojaPreenchida, padraoFundo: 'xadrez' });

    expect(within(grupo()).getAllByRole('radio').map((r) => r.getAttribute('value'))).toEqual(PADROES_FUNDO);
    expect(opcao('Xadrez')).toBeChecked();
    expect(opcao('Listras diagonais')).not.toBeChecked();
  });

  it('a prévia acompanha a escolha antes de salvar, e as miniaturas usam a cor da loja', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida);
    expect(previa().querySelector('.fundo-padrao-bolinhas')).toBeNull();

    await userEvent.click(opcao('Bolinhas'));

    expect(previa().querySelector('.fundo-padrao-bolinhas')).not.toBeNull();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    expect(grupo()).toHaveStyle({ '--cor-principal': lojaPreenchida.corPrincipal });
  });

  it('salva o padrão escolhido e confirma', async () => {
    const fetchSimulado = await abrirTela(lojaPreenchida, [200, { ...lojaPreenchida, padraoFundo: 'ondas' }]);

    await userEvent.click(opcao('Ondas'));
    await userEvent.click(salvarPadrao());

    expect(await screen.findByText('Padrão salvo.')).toBeInTheDocument();
    const { url, opcoes } = chamadaFeita(fetchSimulado, 2);
    expect(new URL(url).pathname).toBe('/api/painel/loja/padrao-fundo');
    expect(opcoes.method).toBe('PUT');
    expect(JSON.parse(String(opcoes.body))).toEqual({ padraoFundo: 'ondas' });
  });

  it('mostra o erro da API sem perder a escolha', async () => {
    await abrirTela(lojaPreenchida, [403, respostaErro('ACESSO_NEGADO', 'Sem permissão.')]);

    await userEvent.click(opcao('Losangos'));
    await userEvent.click(salvarPadrao());

    expect(await screen.findByRole('alert')).toHaveTextContent('Sem permissão.');
    expect(opcao('Losangos')).toBeChecked();
  });

  it('mudar a escolha depois de salvar tira a confirmação', async () => {
    await abrirTela(lojaPreenchida, [200, lojaPreenchida]);

    await userEvent.click(salvarPadrao());
    await screen.findByText('Padrão salvo.');
    await userEvent.click(opcao('Listras diagonais'));

    expect(screen.queryByText('Padrão salvo.')).toBeNull();
  });
});

describe('TelaAparencia: prévia no desktop e no celular', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  function simularLargura(desktop: boolean) {
    vi.stubGlobal('matchMedia', (consulta: string) => ({
      matches: desktop,
      media: consulta,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
  }

  it('no desktop mostra a prévia fixa na coluna e não mostra o botão flutuante', async () => {
    simularLargura(true);
    await abrirTela(lojaPreenchida);

    expect(previa()).toHaveClass('lg:sticky');    expect(previa()).toHaveClass('lg:top-22');

    expect(screen.queryByRole('button', { name: 'Ver prévia' })).toBeNull();
  });

  it('no celular esconde a prévia da página e abre o modal refletindo escolhas ainda não salvas', async () => {
    simularLargura(false);
    await abrirTela(lojaPreenchida);

    expect(screen.queryByRole('region', { name: 'Prévia do cardápio' })).toBeNull();
    const botaoPrevia = screen.getByRole('button', { name: 'Ver prévia' });
    expect(botaoPrevia).toHaveAttribute('aria-expanded', 'false');
    expect(botaoPrevia).not.toHaveFocus();

    await digitarCor('#FFD600');
    await userEvent.click(within(screen.getByRole('radiogroup', { name: 'Estilo do cabeçalho' })).getByRole('radio', { name: 'Compacto fixo' }));
    await userEvent.click(within(screen.getByRole('radiogroup', { name: 'Padrão de fundo' })).getByRole('radio', { name: 'Bolinhas' }));

    await userEvent.click(botaoPrevia);

    expect(botaoPrevia).toHaveAttribute('aria-expanded', 'true');
    const dialogo = screen.getByRole('dialog', { name: 'Prévia do cardápio' });
    expect(dialogo.querySelector('header')).toHaveAttribute('data-estilo-cabecalho', 'compacto');
    expect(dialogo.querySelector('.fundo-padrao-bolinhas')).not.toBeNull();
    expect(dialogo.querySelector('[style*="--cor-principal"]')).toHaveStyle({
      '--cor-principal': '#FFD600',
      '--cor-principal-contraste': '#000000',
    });

    await userEvent.click(within(dialogo).getByRole('button', { name: 'Fechar' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(botaoPrevia).toHaveAttribute('aria-expanded', 'false');
    expect(botaoPrevia).toHaveFocus();
  });

  it('no celular o modal fecha com Esc e devolve o foco ao botão', async () => {
    simularLargura(false);
    await abrirTela(lojaPreenchida);
    const botaoPrevia = screen.getByRole('button', { name: 'Ver prévia' });

    await userEvent.click(botaoPrevia);
    const dialogo = screen.getByRole('dialog', { name: 'Prévia do cardápio' }) as HTMLDialogElement;

    act(() => dialogo.close());

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(botaoPrevia).toHaveFocus();
  });
});

describe('TelaAparencia: abertura', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('se a loja não abre, oferece tentar de novo', async () => {
    simularRespostasApi(
      [200, sessaoLojista],
      [403, respostaErro('ACESSO_NEGADO', 'Sem permissão.')],
      [200, lojaPreenchida],
    );
    render(
      <ProvedorSessao>
        <CascaPainel>
          <TelaAparencia />
        </CascaPainel>
      </ProvedorSessao>,
    );

    expect(await screen.findByText('Sem permissão.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('form', { name: 'Cor principal' })).toBeInTheDocument();
  });
});

describe('TelaAparencia: prévia da imagem escolhida (R4-6)', () => {
  const miniatura = (formulario: HTMLElement) => within(formulario).queryByRole('img', { name: 'Prévia da imagem escolhida' });
  const formularioCapa = () => screen.getByRole('form', { name: 'Foto de capa' });

  beforeEach(() => {
    configurarBaseApi();
    simularCompressao();
    simularCanvasRecorte();
    vi.spyOn(URL, 'createObjectURL').mockImplementation((arquivo) => `blob:${(arquivo as File).name}`);
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
  });

  it('capa: a miniatura aparece ao escolher, ao lado do campo, e some depois do envio', async () => {
    await abrirTela(lojaPreenchida, [200, { ...lojaPreenchida, capaUrl: 'http://imagens.teste/capa.webp' }]);
    const campo = within(formularioCapa()).getByLabelText('Imagem da capa');

    await userEvent.upload(campo, imagem('capa.jpg', 'image/jpeg'));

    expect(miniatura(formularioCapa())).toHaveAttribute('src', 'blob:capa.jpg');
    expect(miniatura(formularioCapa())).toHaveClass('object-cover');
    expect(within(formularioCapa()).queryByRole('img', { name: 'Capa atual' })).toBeNull();
    await userEvent.click(within(formularioCapa()).getByRole('button', { name: 'Enviar capa' }));
    expect(await within(formularioCapa()).findByText('Capa enviada.')).toBeInTheDocument();
    expect(miniatura(formularioCapa())).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:capa.jpg');
  });

  it('logo: escolher o arquivo não mostra miniatura; cancelar o recorte também não', async () => {
    await abrirTela(lojaPreenchida);

    await escolherImagem(imagem('logo.png', 'image/png'));
    expect(miniatura(formularioLogo())).toBeNull();
    const dialogo = await screen.findByRole('dialog', { name: 'Recortar logo' });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));

    expect(miniatura(formularioLogo())).toBeNull();
  });

  it('logo: a miniatura é a do recorte confirmado, durante o envio, e some no sucesso', async () => {
    await abrirTela(lojaPreenchida);
    let responder: (resposta: Response) => void = () => undefined;
    vi.mocked(fetch).mockImplementationOnce(() => new Promise<Response>((resolver) => (responder = resolver)));

    await escolherImagem(imagem('logo.png', 'image/png'));
    const dialogo = await screen.findByRole('dialog', { name: 'Recortar logo' });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Usar recorte' }));

    expect(await within(formularioLogo()).findByRole('img', { name: 'Prévia da imagem escolhida' })).toHaveClass('object-contain');
    expect(within(formularioLogo()).queryByRole('img', { name: 'Logo atual' })).toBeNull();
    responder(new Response(JSON.stringify({ ...lojaPreenchida, logoUrl: URL_LOGO }), { status: 200 }));
    expect(await within(formularioLogo()).findByText('Logo enviado.')).toBeInTheDocument();
    expect(miniatura(formularioLogo())).toBeNull();
    expect(within(formularioLogo()).getByRole('img', { name: 'Logo atual' })).toHaveAttribute('src', URL_LOGO);
  });

  it('logo: na falha da API a miniatura some e o campo esvazia', async () => {
    await abrirTela(lojaComLogo, [413, respostaErro('IMAGEM_MUITO_GRANDE', 'A imagem passa do tamanho máximo.')]);

    await escolherImagem(imagem('logo.png', 'image/png'));
    const dialogo = await screen.findByRole('dialog', { name: 'Recortar logo' });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Usar recorte' }));

    expect(await within(formularioLogo()).findByRole('alert')).toHaveTextContent('A imagem passa do tamanho máximo.');
    expect(miniatura(formularioLogo())).toBeNull();
    expect(within(formularioLogo()).getByLabelText('Imagem do logo')).toHaveValue('');
    expect(within(formularioLogo()).getByRole('img', { name: 'Logo atual' })).toHaveAttribute('src', URL_LOGO);
  });
});
