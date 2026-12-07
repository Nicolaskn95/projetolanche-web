'use client';

import { useState } from 'react';

import { CampoSenha } from '@/componentes/base/campo-senha';
import { CampoSenhaNova } from '@/componentes/base/campo-senha-nova';
import { CartaoFormulario } from '@/componentes/painel/loja/cartao-formulario';
import { type TrocarSenhaEntrada, trocarSenhaEntradaSchema, type UsuarioSessao } from '@/contratos';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { useSessao } from '@/sessao/provedor-sessao';

const CAMPOS = ['senhaAtual', 'novaSenha'] as const;

const MENSAGEM_SENHA_TROCADA = 'Senha alterada. Os outros aparelhos foram desconectados.';

function DadosDoUsuario({ usuario }: { readonly usuario: UsuarioSessao }) {
  return (
    <section
      aria-label="Seus dados"
      className="flex flex-col gap-4 rounded-2xl border border-borda bg-superficie p-5 shadow-xs md:p-8"
    >
      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <dt className="text-sm font-semibold text-texto-suave">Nome</dt>
          <dd className="text-lg font-semibold break-words">{usuario.nome}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-sm font-semibold text-texto-suave">E-mail de acesso</dt>
          <dd className="text-lg font-semibold break-all">{usuario.email}</dd>
        </div>
      </dl>
      <p className="text-sm text-texto-suave">O e-mail de acesso não pode ser alterado.</p>
    </section>
  );
}

interface PropriedadesFormularioTrocarSenha {
  /** Serviço da área: `PUT /api/painel/senha` ou `PUT /api/admin/senha`. */
  readonly trocarSenha: (tokenAcesso: string, entrada: TrocarSenhaEntrada) => Promise<void>;
}

/** Senha atual e nova senha. Com sucesso o formulário volta vazio; a sessão deste aparelho continua. */
function FormularioTrocarSenha({ trocarSenha }: PropriedadesFormularioTrocarSenha) {
  const { chamarAutenticado } = useSessao();
  const [chaveDosCampos, setChaveDosCampos] = useState(() => crypto.randomUUID());
  const { erros, enviando, concluido, aoEnviar } = useEnvioFormulario({
    esquema: trocarSenhaEntradaSchema,
    campos: CAMPOS,
    enviar: (entrada) => chamarAutenticado((token) => trocarSenha(token, entrada)),
    aoConcluir: () => setChaveDosCampos(crypto.randomUUID()),
    continuaNaTela: true,
  });

  return (
    <CartaoFormulario
      titulo="Trocar senha"
      descricao="Ao trocar, a sua senha antiga deixa de valer e os outros aparelhos conectados saem da conta."
      erroGeral={erros.geral}
      enviando={enviando}
      avisoConcluido={concluido ? MENSAGEM_SENHA_TROCADA : undefined}
      rotuloBotao="Trocar senha"
      textoEnviando="Salvando…"
      aoEnviar={(evento) => void aoEnviar(evento)}
    >
      <div key={chaveDosCampos} className="flex flex-col gap-5">
        <CampoSenha rotulo="Senha atual" nome="senhaAtual" autoComplete="current-password" erro={erros.campos.senhaAtual} />
        <CampoSenhaNova rotulo="Nova senha" nome="novaSenha" erro={erros.campos.novaSenha} />
      </div>
    </CartaoFormulario>
  );
}

/**
 * Perfil de quem está logado (RF39, RF14): nome e e-mail só para leitura e a troca de senha.
 * Serve ao lojista e ao Super Admin; só muda o serviço recebido. Não usa `AreaAlteravel`:
 * trocar a senha funciona com a loja bloqueada.
 */
export function TelaPerfil({ trocarSenha }: PropriedadesFormularioTrocarSenha) {
  const { estado } = useSessao();
  if (estado.situacao !== 'ativa') {
    return null;
  }
  return (
    <section className="flex flex-col gap-8">
      <div className="flex max-w-2xl flex-col gap-2">
        <h1 className="font-titulo text-3xl leading-tight font-bold tracking-tight md:text-4xl">Perfil</h1>
        <p className="text-lg leading-relaxed text-texto-suave">Seus dados de acesso e a senha da conta.</p>
      </div>
      <div className="flex max-w-2xl flex-col gap-6">
        <DadosDoUsuario usuario={estado.sessao.usuario} />
        <FormularioTrocarSenha trocarSenha={trocarSenha} />
      </div>
    </section>
  );
}
