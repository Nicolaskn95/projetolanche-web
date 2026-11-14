import type { Metadata } from 'next';

import { FormularioCadastro } from '@/componentes/painel/formulario-cadastro';
import { criarPaginaAcesso } from '@/componentes/painel/pagina-acesso';

export const metadata: Metadata = { title: 'Criar conta' };

export default criarPaginaAcesso({
  titulo: 'Crie a conta da sua loja',
  descricao: 'Em seguida você entra no painel e monta o cardápio.',
  Formulario: FormularioCadastro,
});
