'use client';

import { useId } from 'react';

import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { Folha, fecharFolha } from '@/componentes/base/folha';
import {
  type CriarContaLojistaEntrada,
  criarContaLojistaEntradaSchema,
  DIAS_TESTE_GRATIS,
  type LojaAdmin,
} from '@/contratos';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { criarContaLojista } from '@/servicos/lojas-admin.servico';
import { useSessao } from '@/sessao/provedor-sessao';

/** Os campos, na ordem da tela (o foco vai para o primeiro com erro). */
const CAMPOS = ['nome', 'email', 'nomeLoja', 'slug'] as const;

interface PropriedadesDialogoCriarConta {
  /** A conta foi criada; a loja é a devolvida pelo servidor. */
  readonly aoCriar: (loja: LojaAdmin) => void;
  readonly aoFechar: () => void;
}

/**
 * Criar conta de lojista pelo Super Admin (RF14): nome, e-mail, loja e endereço, sem senha. O lojista define a
 * senha pelo link que recebe por e-mail. Valida pelo contrato antes de enviar e mostra cada erro da API no seu campo.
 */
export function DialogoCriarConta({ aoCriar, aoFechar }: PropriedadesDialogoCriarConta) {
  const idTitulo = useId();
  const { chamarAutenticado } = useSessao();
  const { erros, enviando, aoEnviar } = useEnvioFormulario<CriarContaLojistaEntrada, LojaAdmin>({
    esquema: criarContaLojistaEntradaSchema,
    campos: CAMPOS,
    enviar: (entrada) => chamarAutenticado((token) => criarContaLojista(token, entrada)),
    aoConcluir: aoCriar,
  });

  return (
    <Folha idTitulo={idTitulo} aoFechar={aoFechar}>
      <form
        noValidate
        onSubmit={(evento) => void aoEnviar(evento)}
        className="flex flex-col gap-5 overflow-y-auto p-5 md:p-8"
      >
        <div className="flex flex-col gap-2">
          <h2 id={idTitulo} className="font-titulo text-2xl font-extrabold tracking-tight">
            Criar conta de lojista
          </h2>
          <p className="leading-relaxed text-texto-suave">
            O lojista recebe por e-mail um link para definir a senha, válido por 1 hora. A loja começa com{' '}
            {DIAS_TESTE_GRATIS} dias de teste grátis.
          </p>
        </div>
        <AvisoErro mensagem={erros.geral} />
        <CampoTexto
          rotulo="Nome do lojista"
          nome="nome"
          autoComplete="off"
          required
          autoFocus
          erro={erros.campos.nome}
        />
        <CampoTexto
          rotulo="E-mail"
          nome="email"
          type="email"
          autoComplete="off"
          inputMode="email"
          required
          erro={erros.campos.email}
        />
        <CampoTexto rotulo="Nome da loja" nome="nomeLoja" autoComplete="off" required erro={erros.campos.nomeLoja} />
        <CampoTexto
          rotulo="Endereço do cardápio"
          nome="slug"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          dica="Letras minúsculas, números e hífen. Não dá para trocar depois."
          erro={erros.campos.slug}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Botao variante="secundario" onClick={fecharFolha}>
            Cancelar
          </Botao>
          <Botao type="submit" textoCarregando={enviando ? 'Criando a conta…' : undefined}>
            Criar conta
          </Botao>
        </div>
      </form>
    </Folha>
  );
}
