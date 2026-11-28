import { useEffect, useState } from 'react';

import { validarCupom } from '@/servicos/cupom-publico.servico';
import { ErroApi } from '@/servicos/api/erro-api';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';

import { type CupomAplicado, entradaDaValidacao } from './cupom';

/**
 * O cupom do checkout (RF18, seção 5.5): um por pedido, só no estado da página (nunca no
 * `localStorage`, seção 3.11). `aplicar` valida pelo servidor; aplicar outro troca o anterior.
 * Só um veredito `CUPOM_INVALIDO` tira o cupom aplicado; um erro de conexão ou o limite de
 * requisições mostram a mensagem e deixam o que já estava aplicado.
 *
 * O desconto vale para o subtotal em que foi validado: se o subtotal estimado muda, o cupom é
 * validado de novo e `conferindo` fica `true` até a resposta, para o "Finalizar" esperar. Nessa
 * conferência qualquer falha tira o cupom, para nunca mostrar um desconto que não se sabe válido.
 */
export function useCupom(slug: string, subtotal: number, whatsapp: string | null) {
  const [aplicado, setAplicado] = useState<CupomAplicado | null>(null);
  const [erro, setErro] = useState<string | undefined>(undefined);
  const [validando, setValidando] = useState(false);
  const codigoDesatualizado = aplicado !== null && aplicado.subtotal !== subtotal ? aplicado.codigo : null;

  useEffect(() => {
    if (codigoDesatualizado === null) {
      return;
    }
    let atual = true;
    void validar(slug, codigoDesatualizado, subtotal, whatsapp).then((resultado) => {
      if (atual) {
        setAplicado(resultado.cupom);
        setErro(resultado.erro);
      }
    });
    return () => {
      atual = false;
    };
  }, [codigoDesatualizado, slug, subtotal, whatsapp]);

  /** Valida o código digitado; `true` se o cupom foi aplicado. */
  async function aplicar(texto: string): Promise<boolean> {
    setValidando(true);
    setErro(undefined);
    const resultado = await validar(slug, texto, subtotal, whatsapp);
    setValidando(false);
    setErro(resultado.erro);
    if (resultado.cupom !== null || resultado.veredito) {
      setAplicado(resultado.cupom);
    }
    return resultado.cupom !== null;
  }

  /** O servidor recusou o cupom na criação do pedido: tira o cupom e mostra o motivo no campo. */
  function descartar(mensagem: string) {
    setAplicado(null);
    setErro(mensagem);
  }

  function remover() {
    setAplicado(null);
    setErro(undefined);
  }

  return { aplicado, erro, validando, conferindo: validando || codigoDesatualizado !== null, aplicar, descartar, remover };
}

/** `cupom: null` é falha; `veredito` diz se foi o servidor quem recusou o cupom (CUPOM_INVALIDO). */
interface Resultado {
  readonly cupom: CupomAplicado | null;
  readonly erro: string | undefined;
  readonly veredito?: boolean;
}

function recusado(erro: string, veredito: boolean): Resultado {
  return { cupom: null, erro, veredito };
}

async function validar(slug: string, texto: string, subtotal: number, whatsapp: string | null): Promise<Resultado> {
  const entrada = entradaDaValidacao(texto, subtotal, whatsapp);
  if (!entrada.sucesso) {
    return recusado(entrada.mensagem, false);
  }
  try {
    const { codigo, desconto } = await validarCupom(slug, entrada.entrada);
    return { cupom: { codigo, desconto, subtotal }, erro: undefined };
  } catch (erro) {
    return recusado(mensagemDoErro(erro), erro instanceof ErroApi && erro.codigo === 'CUPOM_INVALIDO');
  }
}
