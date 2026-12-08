'use client';

import { useEffect, useRef, useState } from 'react';

import { comprimirImagem, ErroLeituraImagem, problemaDaImagem } from '@/utilitarios/comprimir-imagem';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';

export type AcaoImagem = 'enviando' | 'removendo';

interface OpcoesEnvioImagem {
  /** Envia o arquivo já comprimido e guarda o que a API devolveu. */
  readonly enviar: (comprimido: File) => Promise<void>;
  /** Remove a imagem atual e guarda o estado sem imagem. */
  readonly remover: () => Promise<void>;
  /** Confirmações mostradas depois de cada ação concluída. */
  readonly avisos: { readonly enviado: string; readonly removido: string };
  /** Largura máxima após a compressão, em pixels; sem ela vale a do contrato (800 px). */
  readonly larguraMaxima?: number;
}

/** A mensagem do erro: a da leitura da imagem no navegador, ou a da API. */
function mensagemDaFalha(erro: unknown): string {
  return erro instanceof ErroLeituraImagem ? erro.message : mensagemDoErro(erro);
}

/**
 * Envio e remoção de uma imagem (logo ou foto do produto, RNF17): o arquivo escolhido é
 * conferido e comprimido no navegador antes de ir para a API. Uma ação de cada vez; enquanto
 * uma corre, `acao` diz qual, para a tela travar a outra.
 */
export function useEnvioImagem({ enviar, remover, avisos, larguraMaxima }: OpcoesEnvioImagem) {
  const campo = useRef<HTMLInputElement>(null);
  const [acao, setAcao] = useState<AcaoImagem>();
  const [erro, setErro] = useState<string>();
  const [aviso, setAviso] = useState<string>();
  const [previa, setPrevia] = useState<string>();

  /* Uma regra só para a miniatura (R4-6): a URL é liberada ao trocar, limpar ou desmontar. */
  useEffect(() => {
    if (previa === undefined) return;
    return () => URL.revokeObjectURL(previa);
  }, [previa]);

  /** Mostra a miniatura do arquivo, no lugar da anterior. */
  function mostrarPrevia(arquivo: File) {
    setPrevia(URL.createObjectURL(arquivo));
  }

  function limparPrevia() {
    setPrevia(undefined);
  }

  function limparAvisos() {
    setErro(undefined);
    setAviso(undefined);
  }

  function mostrarErro(mensagem: string) {
    setAviso(undefined);
    setErro(mensagem);
  }

  async function executar(qual: AcaoImagem, tarefa: () => Promise<void>, avisoConcluido: string) {
    limparAvisos();
    setAcao(qual);
    try {
      await tarefa();
      setAviso(avisoConcluido);
    } catch (falha) {
      setErro(mensagemDaFalha(falha));
    }
    setAcao(undefined);
  }

  /** Comprime e envia um arquivo já conferido (ex.: saída do recorte do logo). */
  function enviarArquivo(arquivo: File) {
    mostrarPrevia(arquivo);
    void executar(
      'enviando',
      async () => {
        try {
          await enviar(await comprimirImagem(arquivo, larguraMaxima));
        } finally {
          (campo.current as HTMLInputElement).value = '';
          limparPrevia();
        }
      },
      avisos.enviado,
    );
  }

  /** Confere, comprime e envia o arquivo escolhido no campo; com problema, só mostra o aviso. */
  function enviarEscolhida() {
    const entrada = campo.current as HTMLInputElement;
    const arquivo = entrada.files![0];
    const problema = arquivo === undefined ? 'Escolha uma imagem.' : problemaDaImagem(arquivo);
    if (problema !== undefined) {
      mostrarErro(problema);
      entrada.focus();
      return;
    }
    enviarArquivo(arquivo as File);
  }

  function limparCampo() {
    const entrada = campo.current as HTMLInputElement;
    entrada.value = '';
    entrada.focus();
  }

  function removerAtual() {
    void executar('removendo', remover, avisos.removido);
  }

  return {
    campo,
    acao,
    erro,
    aviso,
    previa,
    mostrarPrevia,
    limparPrevia,
    limparAvisos,
    mostrarErro,
    limparCampo,
    enviarArquivo,
    enviarEscolhida,
    removerAtual,
  };
}

export type EnvioImagem = ReturnType<typeof useEnvioImagem>;
