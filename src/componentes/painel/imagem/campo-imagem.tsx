'use client';

import { useId } from 'react';

import { Botao } from '@/componentes/base/botao';
import { type AjusteImagem, ImagemArmazenada } from '@/componentes/base/imagem-armazenada';
import type { EnvioImagem } from '@/ganchos/use-envio-imagem';
import { problemaDaImagem, TIPOS_ACEITOS_NO_CAMPO } from '@/utilitarios/comprimir-imagem';

import { IconeImagem } from './icone-imagem';

interface PropriedadesCampoImagem {
  readonly envio: EnvioImagem;
  readonly imagemUrl: string | null;
  /** Texto alternativo da imagem atual. */
  readonly descricaoImagem: string;
  /** A logo aparece inteira; a foto cobre o quadro, como no cardápio. */
  readonly ajuste: AjusteImagem;
  readonly rotuloCampo: string;
  readonly textoSemImagem: string;
  readonly rotuloRemover: string;
  /** Chamado quando um arquivo é escolhido no campo (usado para abrir o recorte do logo). */
  readonly aoEscolherArquivo?: (arquivo: File) => void;
}

/** O logo ganha respiro no quadro; a foto o cobre até a borda. */
const RESPIRO_DO_AJUSTE: Readonly<Record<AjusteImagem, string | undefined>> = {
  contida: 'p-2',
  cortada: undefined,
};

interface PropriedadesQuadroImagem {
  readonly url: string | null;
  readonly descricao: string;
  readonly ajuste: AjusteImagem;
}

/** A imagem atual, ou o ícone de imagem quando ainda não há nenhuma. */
function QuadroImagem({ url, descricao, ajuste }: PropriedadesQuadroImagem) {
  return (
    <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl border border-dashed border-borda bg-fundo">
      {url === null ? (
        <IconeImagem className="size-10" />
      ) : (
        <ImagemArmazenada
          url={url}
          descricao={descricao}
          lado={96}
          ajuste={ajuste}
          className={RESPIRO_DO_AJUSTE[ajuste]}
        />
      )}
    </div>
  );
}

/** A miniatura do arquivo escolhido, com o mesmo ajuste do quadro; some se o navegador não a lê. */
function MiniaturaDaPrevia({
  url,
  ajuste,
  aoFalhar,
}: {
  readonly url: string;
  readonly ajuste: AjusteImagem;
  readonly aoFalhar: () => void;
}) {
  return (
    <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-borda bg-fundo">
      {/* eslint-disable-next-line @next/next/no-img-element -- blob local, sem otimização possível */}
      <img
        src={url}
        alt="Prévia da imagem escolhida"
        onError={aoFalhar}
        className={`size-full ${ajuste === 'contida' ? 'object-contain p-1' : 'object-cover'}`}
      />
    </span>
  );
}

/**
 * A imagem atual, o campo de arquivo (só JPEG, PNG e WebP) e o botão de remover. Tudo trava
 * enquanto um envio ou uma remoção está em andamento.
 */
export function CampoImagem({
  envio,
  imagemUrl,
  descricaoImagem,
  ajuste,
  rotuloCampo,
  textoSemImagem,
  rotuloRemover,
  aoEscolherArquivo,
}: PropriedadesCampoImagem) {
  const idCampo = useId();
  const idDica = `${idCampo}-dica`;
  const { campo, acao, previa, limparAvisos, removerAtual } = envio;
  const ocupado = acao !== undefined;
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
      <QuadroImagem url={imagemUrl} descricao={descricaoImagem} ajuste={ajuste} />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        {imagemUrl === null && <p className="text-base font-semibold">{textoSemImagem}</p>}
        <div className="flex flex-col gap-2">
          <label htmlFor={idCampo} className="text-sm font-semibold">
            {rotuloCampo}
          </label>
          <div className="flex items-center gap-3">
            <input
              ref={campo}
              id={idCampo}
              type="file"
              accept={TIPOS_ACEITOS_NO_CAMPO}
              aria-describedby={idDica}
              onChange={(evento) => {
                limparAvisos();
                envio.limparPrevia();
                const arquivo = evento.currentTarget.files![0];
                if (arquivo === undefined) {
                  return;
                }
                if (aoEscolherArquivo !== undefined) {
                  aoEscolherArquivo(arquivo);
                } else if (problemaDaImagem(arquivo) === undefined) {
                  envio.mostrarPrevia(arquivo);
                }
              }}
              disabled={ocupado}
              className="min-w-0 flex-1 text-sm text-texto-suave file:mr-4 file:min-h-11 file:cursor-pointer file:rounded-full file:border file:border-borda file:bg-superficie file:px-5 file:text-sm file:font-semibold file:text-texto file:transition-colors hover:file:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto disabled:cursor-not-allowed disabled:opacity-60"
            />
            {previa !== undefined && <MiniaturaDaPrevia url={previa} ajuste={ajuste} aoFalhar={envio.limparPrevia} />}
          </div>
          <p id={idDica} className="text-sm text-texto-suave">
            JPEG, PNG ou WebP, até 10 MB. Antes do envio a imagem é convertida para WebP e reduzida.
          </p>
        </div>
        {imagemUrl !== null && (
          <Botao
            variante="secundario"
            onClick={removerAtual}
            disabled={ocupado}
            textoCarregando={acao === 'removendo' ? 'Removendo…' : undefined}
            className="self-start"
          >
            {rotuloRemover}
          </Botao>
        )}
      </div>
    </div>
  );
}
