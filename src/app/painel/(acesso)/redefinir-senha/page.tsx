import type { Metadata } from 'next';

import { FormularioRedefinirSenha } from '@/componentes/painel/formulario-redefinir-senha';
import { PaginaAcesso } from '@/componentes/painel/pagina-acesso';
import { tokenRedefinicaoDoLink } from '@/utilitarios/token-redefinicao';

export const metadata: Metadata = { title: 'Redefinir senha' };

/** Recebe o `?token=` do link enviado por e-mail (RF22). */
export default async function PaginaRedefinirSenha({ searchParams }: PageProps<'/painel/redefinir-senha'>) {
  const { token } = await searchParams;
  return (
    <PaginaAcesso
      titulo="Criar uma senha nova"
      descricao="Depois de salvar, entre no painel com a senha nova."
    >
      <FormularioRedefinirSenha token={tokenRedefinicaoDoLink(token)} />
    </PaginaAcesso>
  );
}
