'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { type RedefinirSenhaEntrada, redefinirSenhaEntradaSchema } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { LinkBotao } from '@/componentes/base/link-botao';
import { QuadroAviso } from '@/componentes/base/quadro-aviso';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { ErroApi } from '@/servicos/api/erro-api';
import { redefinirSenha } from '@/servicos/autenticacao.servico';

const CAMPOS = ['novaSenha'] as const;

/** Mensagem do link sem token válido, quando a API nem chega a ser chamada. */
const MENSAGEM_LINK_SEM_TOKEN = 'Este link de redefinição está incompleto ou não é válido.';

/**
 * Redefine a senha. `TOKEN_REDEFINICAO_INVALIDO` não é erro do formulário, e sim o fim dele:
 * devolve a mensagem da API para a tela mostrar o link inválido. O resto segue como erro.
 */
async function enviarRedefinicao(entrada: RedefinirSenhaEntrada): Promise<string | undefined> {
  try {
    await redefinirSenha(entrada);
    return undefined;
  } catch (erro) {
    if (erro instanceof ErroApi && erro.codigo === 'TOKEN_REDEFINICAO_INVALIDO') {
      return erro.mensagem;
    }
    throw erro;
  }
}

interface PropriedadesFormularioRedefinirSenha {
  /** Token do link, já validado; ausente, o link é inválido. */
  readonly token: string | undefined;
}

/** Nova senha pelo link do e-mail (RF22). Com sucesso leva ao login, sem iniciar sessão. */
export function FormularioRedefinirSenha({ token }: PropriedadesFormularioRedefinirSenha) {
  const roteador = useRouter();
  const [linkInvalido, setLinkInvalido] = useState(
    token === undefined ? MENSAGEM_LINK_SEM_TOKEN : undefined,
  );
  const { erros, enviando, aoEnviar } = useEnvioFormulario({
    esquema: redefinirSenhaEntradaSchema,
    campos: CAMPOS,
    enviar: enviarRedefinicao,
    aoConcluir: (mensagem) =>
      mensagem === undefined ? roteador.replace('/painel/entrar') : setLinkInvalido(mensagem),
  });

  if (linkInvalido !== undefined) {
    return (
      <QuadroAviso
        titulo="Este link não vale mais"
        texto={`${linkInvalido} Peça um link novo: ele vale por 1 hora.`}
      >
        <LinkBotao href="/painel/recuperar-senha" className="self-start">
          Pedir outro link
        </LinkBotao>
      </QuadroAviso>
    );
  }

  return (
    <form noValidate onSubmit={(evento) => void aoEnviar(evento)} className="flex flex-col gap-5">
      <AvisoErro mensagem={erros.geral} />
      <input type="hidden" name="token" value={token} />
      <CampoTexto
        rotulo="Nova senha"
        nome="novaSenha"
        type="password"
        autoComplete="new-password"
        required
        dica="Pelo menos 8 caracteres."
        erro={erros.campos.novaSenha}
      />
      <Botao type="submit" textoCarregando={enviando ? 'Salvando…' : undefined} className="mt-1">
        Salvar nova senha
      </Botao>
    </form>
  );
}
