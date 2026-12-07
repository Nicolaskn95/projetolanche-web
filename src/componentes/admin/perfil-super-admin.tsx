'use client';

import { TelaPerfil } from '@/componentes/perfil/tela-perfil';
import { trocarSenhaSuperAdmin } from '@/servicos/autenticacao.servico';

/** Perfil do Super Admin (RF14): troca a senha por `PUT /api/admin/senha`. */
export function PerfilSuperAdmin() {
  return <TelaPerfil trocarSenha={trocarSenhaSuperAdmin} />;
}
