'use client';

import { type FormEvent, useId, useRef, useState } from 'react';

import type { LojaPainel } from '@/contratos';
import { Botao } from '@/componentes/base/botao';
import { enviarLogo, removerLogo } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import {
  comprimirImagem,
  ErroLeituraImagem,
  problemaDaImagem,
  TIPOS_ACEITOS_NO_CAMPO,
} from '@/utilitarios/comprimir-imagem';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';

import { CartaoFormulario } from '../loja/cartao-formulario';
import { ImagemLogo } from './imagem-logo';

type Acao = 'enviando' | 'removendo';

interface PropriedadesFormularioLogo {
  readonly loja: LojaPainel;
  readonly aoMudarLoja: (loja: LojaPainel) => void;
}

/** A mensagem do erro: a da leitura da imagem no navegador, ou a da API. */
function mensagemDaFalha(erro: unknown): string {
  return erro instanceof ErroLeituraImagem ? erro.message : mensagemDoErro(erro);
}

/** O logo atual, ou o ícone de imagem quando a loja ainda não tem logo. */
function QuadroLogo({ logoUrl }: { readonly logoUrl: string | null }) {
  return (
    <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl border border-dashed border-borda bg-fundo">
      {logoUrl === null ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-8 fill-none stroke-texto-suave stroke-[1.5]">
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <circle cx="9" cy="10" r="2" />
          <path d="m4 18 5-5 3 3 3-3 5 5" />
        </svg>
      ) : (
        <ImagemLogo url={logoUrl} descricao="Logo atual" lado={96} className="p-2" />
      )}
    </div>
  );
}

/**
 * Logo da loja (RF12): o arquivo escolhido é conferido e comprimido no navegador (RNF17) antes
 * de ir para a API; remover volta a loja ao estado sem logo.
 */
export function FormularioLogo({ loja, aoMudarLoja }: PropriedadesFormularioLogo) {
  const { chamarAutenticado } = useSessao();
  const idCampo = useId();
  const idDica = `${idCampo}-dica`;
  const campo = useRef<HTMLInputElement>(null);
  const [acao, setAcao] = useState<Acao>();
  const [erro, setErro] = useState<string>();
  const [aviso, setAviso] = useState<string>();

  function limparAvisos() {
    setErro(undefined);
    setAviso(undefined);
  }

  /** Executa o envio ou a remoção e mostra a loja devolvida, ou a mensagem da falha. */
  async function executar(qual: Acao, tarefa: () => Promise<LojaPainel>, avisoConcluido: string) {
    limparAvisos();
    setAcao(qual);
    try {
      aoMudarLoja(await tarefa());
      setAviso(avisoConcluido);
    } catch (falha) {
      setErro(mensagemDaFalha(falha));
    }
    setAcao(undefined);
  }

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const entrada = campo.current as HTMLInputElement;
    const arquivo = entrada.files?.[0];
    const problema = arquivo === undefined ? 'Escolha uma imagem.' : problemaDaImagem(arquivo);
    if (problema !== undefined) {
      setAviso(undefined);
      setErro(problema);
      entrada.focus();
      return;
    }
    void executar(
      'enviando',
      async () => {
        const comprimido = await comprimirImagem(arquivo as File);
        const lojaAtualizada = await chamarAutenticado((token) => enviarLogo(token, comprimido));
        entrada.value = '';
        return lojaAtualizada;
      },
      'Logo enviado.',
    );
  }

  function aoRemover() {
    void executar(
      'removendo',
      async () => {
        await chamarAutenticado(removerLogo);
        return { ...loja, logoUrl: null };
      },
      'Logo removido.',
    );
  }

  return (
    <CartaoFormulario
      titulo="Logo"
      descricao="Aparece no topo do cardápio e na prévia do link enviado pelo WhatsApp."
      erroGeral={erro}
      enviando={acao === 'enviando'}
      travado={acao !== undefined}
      avisoConcluido={aviso}
      rotuloBotao="Enviar logo"
      textoEnviando="Enviando…"
      aoEnviar={aoEnviar}
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <QuadroLogo logoUrl={loja.logoUrl} />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {loja.logoUrl === null && (
            <p className="text-base font-semibold">Sua loja ainda não tem logo.</p>
          )}
          <div className="flex flex-col gap-2">
            <label htmlFor={idCampo} className="text-sm font-semibold">
              Imagem do logo
            </label>
            <input
              ref={campo}
              id={idCampo}
              type="file"
              accept={TIPOS_ACEITOS_NO_CAMPO}
              aria-describedby={idDica}
              onChange={limparAvisos}
              disabled={acao !== undefined}
              className="w-full max-w-full text-sm text-texto-suave file:mr-4 file:min-h-11 file:cursor-pointer file:rounded-full file:border file:border-borda file:bg-superficie file:px-5 file:text-sm file:font-semibold file:text-texto file:transition-colors hover:file:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto disabled:cursor-not-allowed disabled:opacity-60"
            />
            <p id={idDica} className="text-sm text-texto-suave">
              JPEG, PNG ou WebP, até 10 MB. Antes do envio a imagem é convertida para WebP e
              reduzida.
            </p>
          </div>
          {loja.logoUrl !== null && (
            <Botao
              variante="secundario"
              onClick={aoRemover}
              disabled={acao !== undefined}
              textoCarregando={acao === 'removendo' ? 'Removendo…' : undefined}
              className="self-start"
            >
              Remover logo
            </Botao>
          )}
        </div>
      </div>
    </CartaoFormulario>
  );
}
