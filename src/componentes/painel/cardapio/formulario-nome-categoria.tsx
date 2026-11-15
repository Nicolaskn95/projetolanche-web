'use client';

import type { ReactNode } from 'react';

import { type Categoria, type SalvarCategoriaEntrada, salvarCategoriaEntradaSchema } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { useSessao } from '@/sessao/provedor-sessao';

const CAMPOS = ['nome'] as const;

interface PropriedadesFormularioNomeCategoria {
  readonly rotulo: string;
  readonly rotuloBotao: string;
  /** Nome que o campo já traz (ao renomear). */
  readonly nomeAtual?: string;
  /** O campo recebe o foco ao aparecer (ao abrir a troca de nome, ou depois de criar uma). */
  readonly focarAoAbrir: boolean;
  /** Chama a rota que grava o nome, com o token da sessão. */
  readonly salvar: (tokenAcesso: string, entrada: SalvarCategoriaEntrada) => Promise<Categoria>;
  readonly aoConcluir: (categoria: Categoria) => void;
  /** Ao lado do botão de salvar (ex: "Cancelar"). */
  readonly children?: ReactNode;
}

/**
 * O nome de uma categoria, para criar ou renomear. Valida pelo contrato antes de enviar e
 * mostra no campo o erro devolvido pela API. Depois de salvar ele continua travado: quem o
 * usa o tira da tela ou o troca por um novo, vazio.
 */
export function FormularioNomeCategoria({
  rotulo,
  rotuloBotao,
  nomeAtual,
  focarAoAbrir,
  salvar,
  aoConcluir,
  children,
}: PropriedadesFormularioNomeCategoria) {
  const { chamarAutenticado } = useSessao();
  const { erros, enviando, aoEnviar } = useEnvioFormulario({
    esquema: salvarCategoriaEntradaSchema,
    campos: CAMPOS,
    enviar: (entrada) => chamarAutenticado((token) => salvar(token, entrada)),
    aoConcluir,
  });

  return (
    <form noValidate onSubmit={(evento) => void aoEnviar(evento)} className="flex flex-col gap-3">
      <AvisoErro mensagem={erros.geral} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <CampoTexto
          rotulo={rotulo}
          nome="nome"
          required
          maxLength={60}
          autoComplete="off"
          defaultValue={nomeAtual}
          autoFocus={focarAoAbrir}
          erro={erros.campos.nome}
          className="sm:flex-1"
        />
        <div className="flex flex-wrap gap-2 sm:mt-7">
          <Botao type="submit" textoCarregando={enviando ? 'Salvando…' : undefined} className="min-h-12">
            {rotuloBotao}
          </Botao>
          {children}
        </div>
      </div>
    </form>
  );
}
