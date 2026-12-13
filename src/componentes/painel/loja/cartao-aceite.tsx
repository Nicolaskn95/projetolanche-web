import { atualizarPrazoAceiteEntradaSchema } from '@/contratos';
import { CampoTexto } from '@/componentes/base/campo-texto';
import type { EdicaoLoja } from '@/ganchos/use-edicao-loja';
import { somenteDigitos } from '@/utilitarios/formatar-contato';
import { minutosDaFaixa } from '@/utilitarios/prazo-aceite';
import { CAMPO_AMARELO, CAMPO_PRAZO, CAMPO_VERMELHO } from '@/utilitarios/rascunho-loja';

import { CartaoSecao } from './cartao-secao';

/** O prazo digitado quando vale (inteiro de 5 a 60); senão `undefined` (S4-2). */
function prazoValido(texto: string): number | undefined {
  const resultado = atualizarPrazoAceiteEntradaSchema.safeParse({ [CAMPO_PRAZO]: Number(texto) });
  return resultado.success ? resultado.data.prazoAceiteMinutos : undefined;
}

interface PropriedadesCampoNumero {
  readonly nome: string;
  readonly rotulo: string;
  readonly dica: string;
  readonly valor: string;
  readonly erro?: string;
  readonly aoMudar: (digitos: string) => void;
}

function CampoNumero({ valor, aoMudar, ...campo }: PropriedadesCampoNumero) {
  return (
    <CampoTexto
      {...campo}
      inputMode="numeric"
      autoComplete="off"
      value={valor}
      onChange={(evento) => aoMudar(somenteDigitos(evento.target.value))}
    />
  );
}

/** "Aceite do pedido" (R4-1): prazo de aceite (RF37) e alertas da coluna Novo (item 14). */
export function CartaoAceite({ edicao }: { readonly edicao: EdicaoLoja }) {
  const { rascunho: { prazo, faixas }, erros, mudar } = edicao;
  const prazoDigitado = prazoValido(prazo[CAMPO_PRAZO]);
  const faixa = (nome: typeof CAMPO_AMARELO | typeof CAMPO_VERMELHO, rotulo: string) => (
    <CampoNumero
      nome={nome}
      rotulo={rotulo}
      dica="De 0 a 99."
      valor={faixas[nome]}
      erro={erros[nome]}
      aoMudar={(digitos) => mudar('faixas', (atuais) => ({ ...atuais, [nome]: digitos }))}
    />
  );
  return (
    <CartaoSecao
      titulo="Aceite do pedido"
      descricao="Pedido em Novo sem resposta nesse prazo é cancelado automaticamente e o cliente é avisado. O cancelamento automático não pode ser desligado. O novo prazo vale para os pedidos que chegarem depois de salvar."
    >
      <CampoNumero
        nome={CAMPO_PRAZO}
        rotulo="Prazo de aceite (minutos)"
        dica="De 5 a 60 minutos."
        valor={prazo[CAMPO_PRAZO]}
        erro={erros[CAMPO_PRAZO]}
        aoMudar={(digitos) => mudar('prazo', () => ({ [CAMPO_PRAZO]: digitos }))}
      />
      <div className="flex flex-col gap-4 border-t border-borda pt-6">
        <p className="max-w-prose text-base leading-relaxed text-texto-suave">
          Quanto do prazo de aceite precisa passar para o cartão do pedido ficar amarelo e depois vermelho no Kanban.
        </p>
        <div className="grid gap-5 sm:grid-cols-2">
          {faixa(CAMPO_AMARELO, 'Início do amarelo (%)')}
          {faixa(CAMPO_VERMELHO, 'Início do vermelho (%)')}
        </div>
        {prazoDigitado !== undefined && (
          <p className="text-sm font-semibold text-texto-suave">
            No prazo de {prazoDigitado} min: amarelo aos {minutosDaFaixa(prazoDigitado, Number(faixas[CAMPO_AMARELO]))} min, vermelho
            aos {minutosDaFaixa(prazoDigitado, Number(faixas[CAMPO_VERMELHO]))} min.
          </p>
        )}
      </div>
    </CartaoSecao>
  );
}
