import { CampoTelefone } from '@/componentes/base/campo-mascarado';
import { CampoTexto } from '@/componentes/base/campo-texto';
import type { EdicaoLoja } from '@/ganchos/use-edicao-loja';

import { CartaoSecao } from './cartao-secao';

/** Nome e telefone da loja (RF23). */
export function CartaoContato({ edicao }: { readonly edicao: EdicaoLoja }) {
  const { rascunho, erros, mudarDados } = edicao;
  return (
    <CartaoSecao titulo="Contato" descricao="Aparecem no cardápio para o cliente saber como falar com você.">
      <CampoTexto
        rotulo="Nome da loja"
        nome="nome"
        required
        autoComplete="organization"
        value={rascunho.dados.nome}
        onChange={(evento) => mudarDados({ nome: evento.target.value })}
        erro={erros.nome}
      />
      <CampoTelefone
        rotulo="Telefone"
        nome="telefone"
        required
        dica="Com DDD. É o número que o cliente vê."
        valor={rascunho.dados.telefone}
        aoMudar={(telefone) => mudarDados({ telefone })}
        erro={erros.telefone}
      />
    </CartaoSecao>
  );
}
