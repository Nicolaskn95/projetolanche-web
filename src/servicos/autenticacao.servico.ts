import {
  type CadastrarLojistaEntrada,
  type EntrarEntrada,
  type RedefinirSenhaEntrada,
  rotaCadastrarLojista,
  rotaEntrar,
  rotaRedefinirSenha,
  rotaRenovarSessao,
  rotaSair,
  rotaSolicitarRecuperacaoSenha,
  rotaTrocarSenhaLojista,
  rotaTrocarSenhaSuperAdmin,
  type Sessao,
  type SessaoLojista,
  type SolicitarRecuperacaoSenhaEntrada,
  type TrocarSenhaEntrada,
} from '@/contratos';

import { chamarRotaComCorpo, chamarRotaSemCorpo } from './api/cliente-http';

/** `POST /api/autenticacao/cadastro`: cria loja e lojista e já devolve a sessão (RF21). */
export function cadastrarLojista(entrada: CadastrarLojistaEntrada): Promise<SessaoLojista> {
  return chamarRotaComCorpo(rotaCadastrarLojista, { corpo: entrada });
}

/** `POST /api/autenticacao/entrar`: login de lojista ou Super Admin (RF21). */
export function entrar(entrada: EntrarEntrada): Promise<Sessao> {
  return chamarRotaComCorpo(rotaEntrar, { corpo: entrada });
}

/** `POST /api/autenticacao/renovar`: troca o cookie de renovação por um token de acesso novo. */
export function renovarSessao(): Promise<Sessao> {
  return chamarRotaComCorpo(rotaRenovarSessao);
}

/** `POST /api/autenticacao/sair`: revoga o token de renovação e apaga o cookie. */
export function sair(): Promise<void> {
  return chamarRotaSemCorpo(rotaSair);
}

/** `POST /api/autenticacao/recuperacao-senha`: pede o e-mail de redefinição (RF22). */
export function solicitarRecuperacaoSenha(
  entrada: SolicitarRecuperacaoSenhaEntrada,
): Promise<void> {
  return chamarRotaSemCorpo(rotaSolicitarRecuperacaoSenha, { corpo: entrada });
}

/** `POST /api/autenticacao/redefinicao-senha`: define a nova senha pelo token do link (RF22). */
export function redefinirSenha(entrada: RedefinirSenhaEntrada): Promise<void> {
  return chamarRotaSemCorpo(rotaRedefinirSenha, { corpo: entrada });
}

/** `PUT /api/painel/senha`: o lojista troca a própria senha; os outros aparelhos saem na hora (RF39). */
export function trocarSenhaLojista(tokenAcesso: string, entrada: TrocarSenhaEntrada): Promise<void> {
  return chamarRotaSemCorpo(rotaTrocarSenhaLojista, { tokenAcesso, corpo: entrada });
}

/** `PUT /api/admin/senha`: o Super Admin troca a própria senha, com as mesmas regras (RF14). */
export function trocarSenhaSuperAdmin(tokenAcesso: string, entrada: TrocarSenhaEntrada): Promise<void> {
  return chamarRotaSemCorpo(rotaTrocarSenhaSuperAdmin, { tokenAcesso, corpo: entrada });
}
