import type { Metadata } from 'next';

import { criarPaginaAcesso } from '@/componentes/painel/pagina-acesso';
import { FormularioRecuperarSenha } from '@/componentes/painel/formulario-recuperar-senha';

export const metadata: Metadata = { title: 'Recuperar senha' };

export default criarPaginaAcesso({
  titulo: 'Recuperar a senha',
  descricao: 'Informe o e-mail da sua conta. Mandamos para ele um link para você criar uma senha nova.',
  Formulario: FormularioRecuperarSenha,
});
