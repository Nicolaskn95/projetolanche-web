'use client';

import { useRouter } from 'next/navigation';

import { entrarEntradaSchema } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoSenha } from '@/componentes/base/campo-senha';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { LinkTexto } from '@/componentes/base/link-texto';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { entrar } from '@/servicos/autenticacao.servico';
import { concluirEntrada } from '@/sessao/destino-da-sessao';

const CAMPOS = ['email', 'senha'] as const;

/** Login por e-mail e senha, o mesmo para lojista e Super Admin (RF21). */
export function FormularioEntrar() {
  const roteador = useRouter();
  const { erros, enviando, aoEnviar } = useEnvioFormulario({
    esquema: entrarEntradaSchema,
    campos: CAMPOS,
    enviar: entrar,
    aoConcluir: (sessao) => concluirEntrada(sessao, roteador.replace),
  });

  return (
    <form noValidate onSubmit={(evento) => void aoEnviar(evento)} className="flex flex-col gap-5">
      <AvisoErro mensagem={erros.geral} />
      <CampoTexto
        rotulo="E-mail"
        nome="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        erro={erros.campos.email}
      />
      <div className="flex flex-col gap-3">
        <CampoSenha
          rotulo="Senha"
          nome="senha"
          autoComplete="current-password"
          required
          erro={erros.campos.senha}
        />
        <LinkTexto href="/painel/recuperar-senha" className="self-end text-sm">
          Esqueci minha senha
        </LinkTexto>
      </div>
      <Botao type="submit" textoCarregando={enviando ? 'Entrando…' : undefined} className="mt-1">
        Entrar
      </Botao>
      <p className="text-center text-sm text-texto-suave">
        Ainda não tem conta? <LinkTexto href="/painel/cadastro">Criar conta</LinkTexto>
      </p>
    </form>
  );
}
