import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import imageCompression from 'browser-image-compression';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CardapioPainel, Produto } from '@/contratos';
import { TelaCardapio } from '@/componentes/painel/cardapio/tela-cardapio';
import { CascaPainel } from '@/componentes/painel/casca-painel';
import { ProvedorSessao } from '@/sessao/provedor-sessao';

import { chamadaFeita, configurarBaseApi, type RespostaSimulada, simularRespostasApi } from '../../../apoio/api';
import { respostaErro, sessaoLojista } from '../../../apoio/autenticacao';
import { simularLeituraImagem } from '../../../apoio/imagem';
import { cardapioPreenchido, produtoXSalada } from '../../../apoio/cardapio';

vi.mock('next/navigation', async () => (await import('../../../apoio/navegacao')).moduloNavegacaoSimulado);
vi.mock('browser-image-compression', () => ({ default: vi.fn() }));

const URL_FOTO = 'http://imagens.teste/loja/produtos/65f1a2b3c4d5e6f708192c01/a.webp';
const xSaladaComFoto: Produto = { ...produtoXSalada, fotoUrl: URL_FOTO };
const cardapioComFoto: CardapioPainel = { ...cardapioPreenchido, produtos: [xSaladaComFoto] };
const CAMINHO_FOTO = `/api/painel/cardapio/produtos/${produtoXSalada.id}/foto`;

/** Abre a tela com a sessão renovada e o cardápio dado; as respostas seguintes vêm depois. */
async function abrirTela(inicial: CardapioPainel, ...depois: RespostaSimulada[]) {
  const fetchSimulado = simularRespostasApi([200, sessaoLojista], [200, inicial], ...depois);
  render(
    <ProvedorSessao>
      <CascaPainel>
        <TelaCardapio />
      </CascaPainel>
    </ProvedorSessao>,
  );
  await screen.findByRole('region', { name: 'Produtos' });
  return fetchSimulado;
}

/** Abre a tela e a edição do X-Salada. */
async function editarXSalada(inicial: CardapioPainel, ...depois: RespostaSimulada[]) {
  const fetchSimulado = await abrirTela(inicial, ...depois);
  await userEvent.click(secao().getByRole('button', { name: 'Editar X-Salada' }));
  return fetchSimulado;
}

const secao = () => within(screen.getByRole('region', { name: 'Produtos' }));
const cartao = () => within(secao().getByRole('listitem', { name: 'X-Salada' }));
const foto = () => within(secao().getByRole('group', { name: 'Foto do produto' }));
const campoFoto = () => foto().getByLabelText('Imagem da foto');
const enviarFotoBotao = () => foto().getByRole('button', { name: 'Enviar foto' });

function imagem(nome: string, tipo: string, tamanho = 10) {
  return new File([new Uint8Array(tamanho)], nome, { type: tipo });
}

const imagemComprimida = imagem('saida', 'image/webp', 3);

/** Foto de câmera de 1600 x 1200: a compressão precisa levar a largura a 800 px. */
function simularCompressao() {
  simularLeituraImagem(1600, 1200);
  vi.mocked(imageCompression).mockResolvedValue(imagemComprimida);
}

async function fecharEdicao() {
  await userEvent.click(secao().getByRole('button', { name: 'Cancelar' }));
}

describe('TelaCardapio: foto do produto na lista', () => {
  beforeEach(() => {
    configurarBaseApi();
  });

  it('produto com foto mostra a miniatura', async () => {
    await abrirTela(cardapioComFoto);

    expect(cartao().getByRole('img', { name: 'Foto de X-Salada' })).toHaveAttribute('src', URL_FOTO);
  });

  it('produto sem foto avisa que não tem foto, sem imagem', async () => {
    await abrirTela(cardapioPreenchido);

    expect(cartao().queryByRole('img')).toBeNull();
    expect(cartao().getByText('Sem foto')).toBeInTheDocument();
  });

  it('o produto novo ainda não recebe foto: a foto vem depois de criar, em Editar', async () => {
    await abrirTela(cardapioPreenchido);

    await userEvent.click(secao().getByRole('button', { name: 'Novo produto em Lanches' }));

    expect(secao().queryByRole('group', { name: 'Foto do produto' })).toBeNull();
    expect(secao().getByText('Depois de criar o produto, use Editar para enviar a foto.')).toBeInTheDocument();
  });
});

describe('TelaCardapio: enviar e remover a foto do produto', () => {
  beforeEach(() => {
    configurarBaseApi();
    simularCompressao();
  });

  it('sem foto mostra o estado vazio com ícone de foto, sem o botão de remover, e aceita só JPEG, PNG e WebP', async () => {
    await editarXSalada(cardapioPreenchido);

    expect(foto().getByText('Este produto ainda não tem foto.')).toBeInTheDocument();
    expect(foto().getByText('Sem foto')).toBeInTheDocument();
    expect(secao().getByRole('group', { name: 'Foto do produto' }).querySelector('svg')).not.toBeNull();
    expect(foto().queryByRole('button', { name: 'Remover foto' })).toBeNull();
    expect(campoFoto()).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp');
  });

  it('com foto mostra a foto atual', async () => {
    await editarXSalada(cardapioComFoto);

    expect(foto().getByRole('img', { name: 'Foto atual de X-Salada' })).toHaveAttribute('src', URL_FOTO);
    expect(foto().queryByText('Sem foto')).toBeNull();
  });

  it('comprime para WebP com até 800 px de largura, envia para o produto e passa a mostrar a foto', async () => {
    const fetchSimulado = await editarXSalada(cardapioPreenchido, [200, xSaladaComFoto]);

    const original = imagem('camera.jpg', 'image/jpeg');
    await userEvent.upload(campoFoto(), original);
    expect(screen.queryByRole('dialog')).toBeNull();
    await userEvent.click(enviarFotoBotao());

    expect(await foto().findByText('Foto enviada.')).toBeInTheDocument();
    expect(imageCompression).toHaveBeenCalledWith(
      original,
      expect.objectContaining({ fileType: 'image/webp', maxWidthOrHeight: 800 }),
    );
    const { url, opcoes } = chamadaFeita(fetchSimulado, 2);
    expect(new URL(url).pathname).toBe(CAMINHO_FOTO);
    expect(opcoes.method).toBe('PUT');
    const enviado = (opcoes.body as FormData).get('arquivo') as File;
    expect(enviado.name).toBe('camera.webp');
    expect(enviado.type).toBe('image/webp');
    expect(enviado.size).toBe(imagemComprimida.size);
    expect(foto().getByRole('img', { name: 'Foto atual de X-Salada' })).toHaveAttribute('src', URL_FOTO);
    expect(campoFoto()).toHaveValue('');

    await fecharEdicao();
    expect(cartao().getByRole('img', { name: 'Foto de X-Salada' })).toHaveAttribute('src', URL_FOTO);
  });

  it('trocar a foto envia a nova e mostra a URL devolvida', async () => {
    const novaUrl = URL_FOTO.replace('a.webp', 'b.webp');
    await editarXSalada(cardapioComFoto, [200, { ...xSaladaComFoto, fotoUrl: novaUrl }]);

    await userEvent.upload(campoFoto(), imagem('outra.png', 'image/png'));
    await userEvent.click(enviarFotoBotao());

    expect(await foto().findByText('Foto enviada.')).toBeInTheDocument();
    expect(foto().getByRole('img', { name: 'Foto atual de X-Salada' })).toHaveAttribute('src', novaUrl);
  });

  it('enviar sem escolher a imagem pede a imagem, sem chamar a API', async () => {
    const fetchSimulado = await editarXSalada(cardapioPreenchido);

    await userEvent.click(enviarFotoBotao());

    expect(foto().getByRole('alert')).toHaveTextContent('Escolha uma imagem.');
    expect(campoFoto()).toHaveFocus();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it('recusa no navegador o formato não aceito, sem comprimir nem enviar', async () => {
    const fetchSimulado = await editarXSalada(cardapioPreenchido);

    await userEvent.upload(campoFoto(), imagem('a.gif', 'image/gif'), { applyAccept: false });
    await userEvent.click(enviarFotoBotao());

    expect(foto().getByRole('alert')).toHaveTextContent('Use uma imagem JPEG, PNG ou WebP.');
    expect(imageCompression).not.toHaveBeenCalled();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it.each([
    [413, 'IMAGEM_MUITO_GRANDE', 'A imagem passa do tamanho máximo.'],
    [415, 'FORMATO_IMAGEM_INVALIDO', 'Formato de imagem não aceito.'],
  ] as const)('mostra a mensagem da API no erro %i %s e mantém o produto sem foto', async (status, codigo, mensagem) => {
    await editarXSalada(cardapioPreenchido, [status, respostaErro(codigo, mensagem)]);

    await userEvent.upload(campoFoto(), imagem('foto.png', 'image/png'));
    await userEvent.click(enviarFotoBotao());

    expect(await foto().findByRole('alert')).toHaveTextContent(mensagem);
    expect(foto().getByText('Este produto ainda não tem foto.')).toBeInTheDocument();
    expect(enviarFotoBotao()).toBeEnabled();
  });

  it('remover a foto volta ao estado sem foto, também na lista', async () => {
    const fetchSimulado = await editarXSalada(cardapioComFoto, [204]);

    await userEvent.click(foto().getByRole('button', { name: 'Remover foto' }));

    expect(await foto().findByText('Foto removida.')).toBeInTheDocument();
    expect(foto().getByText('Este produto ainda não tem foto.')).toBeInTheDocument();
    expect(foto().queryByRole('img')).toBeNull();
    const { url, opcoes } = chamadaFeita(fetchSimulado, 2);
    expect(new URL(url).pathname).toBe(CAMINHO_FOTO);
    expect(opcoes.method).toBe('DELETE');

    await fecharEdicao();
    expect(cartao().queryByRole('img')).toBeNull();
  });

  it('enquanto remove, trava o envio e a escolha de outra imagem', async () => {
    let responder: (resposta: Response) => void = () => undefined;
    await editarXSalada(cardapioComFoto);
    vi.mocked(fetch).mockImplementationOnce(() => new Promise<Response>((resolver) => (responder = resolver)));

    await userEvent.click(foto().getByRole('button', { name: 'Remover foto' }));

    expect(foto().getByRole('button', { name: 'Removendo…' })).toBeDisabled();
    expect(enviarFotoBotao()).toBeDisabled();
    expect(campoFoto()).toBeDisabled();
    responder(new Response(null, { status: 204 }));
    expect(await foto().findByText('Foto removida.')).toBeInTheDocument();
    expect(enviarFotoBotao()).toBeEnabled();
  });

  it('falha ao remover mantém a foto e mostra a mensagem', async () => {
    await editarXSalada(cardapioComFoto, [404, respostaErro('PRODUTO_NAO_ENCONTRADO', 'Produto não encontrado.')]);

    await userEvent.click(foto().getByRole('button', { name: 'Remover foto' }));

    expect(await foto().findByRole('alert')).toHaveTextContent('Produto não encontrado.');
    expect(foto().getByRole('img', { name: 'Foto atual de X-Salada' })).toBeInTheDocument();
  });
});

describe('TelaCardapio: prévia da foto escolhida (R4-6)', () => {
  const miniatura = () => foto().queryByRole('img', { name: 'Prévia da imagem escolhida' });

  beforeEach(() => {
    configurarBaseApi();
    simularCompressao();
    vi.spyOn(URL, 'createObjectURL').mockImplementation((arquivo) => `blob:${(arquivo as File).name}`);
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
  });

  it('ao escolher o arquivo aparece a miniatura, e o quadro continua com a foto salva', async () => {
    await editarXSalada(cardapioComFoto);

    await userEvent.upload(campoFoto(), imagem('nova.jpg', 'image/jpeg'));

    expect(miniatura()).toHaveAttribute('src', 'blob:nova.jpg');
    expect(foto().getByRole('img', { name: 'Foto atual de X-Salada' })).toHaveAttribute('src', URL_FOTO);
  });

  it('escolher outro arquivo troca a miniatura e libera a anterior; esvaziar o campo a tira', async () => {
    await editarXSalada(cardapioComFoto);

    await userEvent.upload(campoFoto(), imagem('a.jpg', 'image/jpeg'));
    await userEvent.upload(campoFoto(), imagem('b.png', 'image/png'));

    expect(miniatura()).toHaveAttribute('src', 'blob:b.png');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:a.jpg');
    await userEvent.upload(campoFoto(), []);
    expect(miniatura()).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:b.png');
  });

  it('arquivo de tipo não aceito não ganha miniatura', async () => {
    await editarXSalada(cardapioPreenchido);

    await userEvent.upload(campoFoto(), imagem('a.gif', 'image/gif'), { applyAccept: false });

    expect(miniatura()).toBeNull();
  });

  it('durante o envio a miniatura fica; no sucesso some, o quadro mostra a imagem devolvida e o campo esvazia', async () => {
    const novaUrl = URL_FOTO.replace('a.webp', 'b.webp');
    await editarXSalada(cardapioComFoto);
    let responder: (resposta: Response) => void = () => undefined;
    vi.mocked(fetch).mockImplementationOnce(() => new Promise<Response>((resolver) => (responder = resolver)));

    await userEvent.upload(campoFoto(), imagem('nova.jpg', 'image/jpeg'));
    await userEvent.click(enviarFotoBotao());

    expect(miniatura()).not.toBeNull();
    expect(foto().getByRole('img', { name: 'Foto atual de X-Salada' })).toHaveAttribute('src', URL_FOTO);
    responder(new Response(JSON.stringify({ ...xSaladaComFoto, fotoUrl: novaUrl }), { status: 200 }));
    expect(await foto().findByText('Foto enviada.')).toBeInTheDocument();
    expect(miniatura()).toBeNull();
    expect(foto().getByRole('img', { name: 'Foto atual de X-Salada' })).toHaveAttribute('src', novaUrl);
    expect(campoFoto()).toHaveValue('');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:nova.jpg');
  });

  it('na falha da API a miniatura some, o campo esvazia e o quadro não muda', async () => {
    await editarXSalada(cardapioComFoto, [413, respostaErro('IMAGEM_MUITO_GRANDE', 'A imagem passa do tamanho máximo.')]);

    await userEvent.upload(campoFoto(), imagem('nova.jpg', 'image/jpeg'));
    await userEvent.click(enviarFotoBotao());

    expect(await foto().findByRole('alert')).toHaveTextContent('A imagem passa do tamanho máximo.');
    expect(miniatura()).toBeNull();
    expect(campoFoto()).toHaveValue('');
    expect(foto().getByRole('img', { name: 'Foto atual de X-Salada' })).toHaveAttribute('src', URL_FOTO);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:nova.jpg');
  });

  it('na falha da compressão a miniatura some e o campo esvazia', async () => {
    await editarXSalada(cardapioComFoto);
    vi.mocked(imageCompression).mockRejectedValue(new Error('falhou'));

    await userEvent.upload(campoFoto(), imagem('nova.jpg', 'image/jpeg'));
    await userEvent.click(enviarFotoBotao());

    expect(await foto().findByRole('alert')).toBeInTheDocument();
    expect(miniatura()).toBeNull();
    expect(campoFoto()).toHaveValue('');
  });

  it('arquivo que o navegador não consegue ler fica sem miniatura', async () => {
    await editarXSalada(cardapioComFoto);
    await userEvent.upload(campoFoto(), imagem('quebrada.jpg', 'image/jpeg'));

    fireEvent.error(miniatura()!);

    expect(miniatura()).toBeNull();
  });

  it('libera a URL da miniatura ao fechar a edição', async () => {
    await editarXSalada(cardapioComFoto);
    await userEvent.upload(campoFoto(), imagem('nova.jpg', 'image/jpeg'));

    await fecharEdicao();

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:nova.jpg');
  });
});
