import type {
  CadastrarLojistaEntrada,
  RespostaErro,
  SessaoLojista,
  SessaoSuperAdmin,
} from '@/contratos';

/** Dados simulados no formato de `sessaoLojistaSchema`. */
export const sessaoLojista: SessaoLojista = {
  tokenAcesso: 'token-acesso-lojista',
  validadeSegundos: 900,
  papel: 'lojista',
  usuario: { id: '65f1a2b3c4d5e6f708192a3b', nome: 'Zé', email: 'ze@lanche.com' },
  loja: { id: '65f1a2b3c4d5e6f708192a3c', nome: 'Lanche do Zé', slug: 'lanche-do-ze' },
};

/** Dados simulados no formato de `sessaoSuperAdminSchema`. */
export const sessaoSuperAdmin: SessaoSuperAdmin = {
  tokenAcesso: 'token-acesso-admin',
  validadeSegundos: 900,
  papel: 'super_admin',
  usuario: { id: '65f1a2b3c4d5e6f708192a3d', nome: 'Admin', email: 'admin@plataforma.com' },
};

export const entradaCadastro: CadastrarLojistaEntrada = {
  nome: 'Zé',
  email: 'ze@lanche.com',
  senha: 'Senha-bem-forte1',
  nomeLoja: 'Lanche do Zé',
  slug: 'lanche-do-ze',
};

/** Monta uma resposta de erro no formato de `respostaErroSchema`. */
export function respostaErro(codigo: RespostaErro['codigo'], mensagem = 'Algo deu errado.'): RespostaErro {
  return { codigo, mensagem, detalhes: [] };
}
