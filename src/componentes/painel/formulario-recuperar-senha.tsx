'use client';

import { useState } from 'react';

import { solicitarRecuperacaoSenhaEntradaSchema } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { LinkBotao } from '@/componentes/base/link-botao';
import { LinkTexto } from '@/componentes/base/link-texto';
import { QuadroAviso } from '@/componentes/base/quadro-aviso';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { solicitarRecuperacaoSenha } from '@/servicos/autenticacao.servico';

const CAMPOS = ['email'] as const;

/**
 * Pedido do link de redefinição (RF22). A confirmação é a mesma para qualquer e-mail, como a
 * API, para não revelar quem tem conta.
 */
export function FormularioRecuperarSenha() {
  const [enviado, setEnviado] = useState(false);
  const { erros, enviando, aoEnviar } = useEnvioFormulario({
    esquema: solicitarRecuperacaoSenhaEntradaSchema,
    campos: CAMPOS,
    enviar: solicitarRecuperacaoSenha,
    aoConcluir: () => setEnviado(true),
  });

  if (enviado) {
    return (
      <QuadroAviso
        titulo="Confira seu e-mail"
        texto="Se houver uma conta com esse e-mail, você vai receber um link para criar uma senha nova. O link vale por 1 hora."
      >
        <LinkBotao href="/painel/entrar" variante="secundario" className="self-start">
          Voltar para entrar
        </LinkBotao>
      </QuadroAviso>
    );
  }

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
      <Botao type="submit" textoCarregando={enviando ? 'Enviando…' : undefined} className="mt-1">
        Enviar link
      </Botao>
      <p className="text-center text-sm text-texto-suave">
        Lembrou a senha? <LinkTexto href="/painel/entrar">Voltar para entrar</LinkTexto>
      </p>
    </form>
  );
}
