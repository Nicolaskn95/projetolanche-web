'use client';

import { TelaPerfil } from '@/componentes/perfil/tela-perfil';
import { trocarSenhaLojista } from '@/servicos/autenticacao.servico';

/** Perfil do lojista (RF39): troca a senha por `PUT /api/painel/senha`. */
export function PerfilLojista() {
  return <TelaPerfil trocarSenha={trocarSenhaLojista} />;
}
