import type { Metadata } from 'next';

import { FormularioEntrar } from '@/componentes/painel/formulario-entrar';
import { criarPaginaAcesso } from '@/componentes/painel/pagina-acesso';

export const metadata: Metadata = { title: 'Entrar' };

export default criarPaginaAcesso({
  titulo: 'Entrar no painel',
  descricao: 'Use o e-mail e a senha da sua conta.',
  Formulario: FormularioEntrar,
});
