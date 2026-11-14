'use client';

import { type FormEvent, useState } from 'react';
import type { ZodType } from 'zod';

import {
  errosDaValidacao,
  errosDoEnvio,
  type ErrosFormulario,
  lerCamposFormulario,
  primeiroCampoComErro,
  SEM_ERROS,
} from '@/utilitarios/erros-formulario';

interface OpcoesEnvioFormulario<E, R> {
  /** Esquema de entrada da rota do contrato: valida no navegador, antes do envio. */
  readonly esquema: ZodType<E>;
  /** Nomes dos campos, na ordem em que aparecem (para o foco ir ao primeiro erro). */
  readonly campos: readonly string[];
  readonly enviar: (entrada: E) => Promise<R>;
  readonly aoConcluir: (resposta: R) => void;
  /**
   * Monta a entrada da rota a partir dos campos lidos do formulário, antes da validação
   * (ex: agrupar `endereco.cep` dentro de `endereco`). Sem ela, a entrada são os campos.
   */
  readonly montarEntrada?: (campos: Record<string, string>) => unknown;
  /** A tela não muda depois do envio (ex: salvar): o formulário destrava e marca `concluido`. */
  readonly continuaNaTela?: boolean;
}

function camposComoEstao(campos: Record<string, string>): unknown {
  return campos;
}

/**
 * Envio de um formulário de rota do contrato: valida pelo esquema, envia, e em caso de erro
 * mostra cada mensagem no seu campo e põe o foco no primeiro campo com erro. Depois do
 * sucesso o formulário continua travado, porque a tela vai mudar, a não ser com
 * `continuaNaTela`.
 */
export function useEnvioFormulario<E, R>({
  esquema,
  campos,
  enviar,
  aoConcluir,
  montarEntrada = camposComoEstao,
  continuaNaTela,
}: OpcoesEnvioFormulario<E, R>) {
  const [erros, setErros] = useState<ErrosFormulario>(SEM_ERROS);
  const [enviando, setEnviando] = useState(false);
  const [concluido, setConcluido] = useState(false);

  function mostrar(formulario: HTMLFormElement, novos: ErrosFormulario) {
    setErros(novos);
    const campo = primeiroCampoComErro(novos, campos);
    if (campo !== undefined) {
      (formulario.elements.namedItem(campo) as HTMLElement).focus();
    }
  }

  async function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    setConcluido(false);
    const resultado = esquema.safeParse(montarEntrada(lerCamposFormulario(formulario)));
    if (!resultado.success) {
      mostrar(formulario, errosDaValidacao(resultado.error));
      return;
    }
    setErros(SEM_ERROS);
    setEnviando(true);
    try {
      aoConcluir(await enviar(resultado.data));
      if (continuaNaTela) {
        setEnviando(false);
        setConcluido(true);
      }
    } catch (erro) {
      setEnviando(false);
      mostrar(formulario, errosDoEnvio(erro, campos));
    }
  }

  /** Tira os erros e o aviso de concluído, quando o formulário mudou depois deles. */
  function limparAvisos() {
    setErros(SEM_ERROS);
    setConcluido(false);
  }

  return { erros, enviando, concluido, aoEnviar, limparAvisos };
}
