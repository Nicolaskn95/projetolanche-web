'use client';

import { useRouter } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';

import { cadastrarLojistaEntradaSchema } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoSenha } from '@/componentes/base/campo-senha';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { LinkTexto } from '@/componentes/base/link-texto';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { cadastrarLojista } from '@/servicos/autenticacao.servico';
import { concluirEntrada } from '@/sessao/destino-da-sessao';

const CAMPOS = ['nome', 'email', 'senha', 'nomeLoja', 'slug'] as const;

/** O endereço do site não muda enquanto a página está aberta. */
const semAssinatura = () => () => undefined;

/** Domínio onde o cardápio vai ficar; no servidor ainda não se sabe, e a prévia mostra só o caminho. */
function useDominio(): string {
  return useSyncExternalStore(semAssinatura, () => window.location.host, () => '');
}

/** Cadastro do lojista: cria a conta e a loja e já entra no painel (RF21). */
export function FormularioCadastro() {
  const roteador = useRouter();
  const dominio = useDominio();
  const [slug, setSlug] = useState('');
  const { erros, enviando, aoEnviar } = useEnvioFormulario({
    esquema: cadastrarLojistaEntradaSchema,
    campos: CAMPOS,
    enviar: cadastrarLojista,
    aoConcluir: (sessao) => concluirEntrada(sessao, roteador.replace),
  });

  return (
    <form noValidate onSubmit={(evento) => void aoEnviar(evento)} className="flex flex-col gap-8">
      <AvisoErro mensagem={erros.geral} />

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 font-titulo text-lg font-bold">Você</legend>
        <CampoTexto rotulo="Seu nome" nome="nome" autoComplete="name" required erro={erros.campos.nome} />
        <CampoTexto
          rotulo="E-mail"
          nome="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          erro={erros.campos.email}
        />
        <CampoSenha
          rotulo="Senha"
          nome="senha"
          autoComplete="new-password"
          required
          dica="Pelo menos 8 caracteres."
          erro={erros.campos.senha}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 font-titulo text-lg font-bold">Sua loja</legend>
        <CampoTexto
          rotulo="Nome da loja"
          nome="nomeLoja"
          autoComplete="organization"
          required
          erro={erros.campos.nomeLoja}
        />
        <CampoTexto
          rotulo="Endereço do cardápio"
          nome="slug"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          dica="Letras minúsculas, números e hífen. Não dá para trocar depois."
          erro={erros.campos.slug}
          onChange={(evento) => setSlug(evento.target.value.trim())}
        />
        <div className="rounded-2xl border border-dashed border-borda px-4 py-4">
          <p className="text-sm text-texto-suave">O link que você vai mandar para os clientes:</p>
          <p
            data-testid="previa-link"
            className="mt-1 font-titulo text-xl font-bold break-all md:text-2xl"
          >
            <span className="text-texto-suave">{dominio}/</span>
            {slug || 'sua-loja'}
          </p>
        </div>
      </fieldset>

      <div className="flex flex-col gap-4">
        <Botao type="submit" textoCarregando={enviando ? 'Criando a conta…' : undefined}>
          Criar conta
        </Botao>
        <p className="text-center text-sm text-texto-suave">
          Já tem conta? <LinkTexto href="/painel/entrar">Entrar</LinkTexto>
        </p>
      </div>
    </form>
  );
}
