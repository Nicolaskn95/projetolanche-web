'use client';

import { type ChangeEvent, type InputHTMLAttributes, type RefObject, useLayoutEffect, useReducer, useRef, useState } from 'react';

import { mascaraDoTextoReais, mascararCep, mascararCpf, mascararDinheiro, mascararTelefone, posicaoAposDigitos, textoReaisDaMascara } from '@/utilitarios/mascaras';
import { juntarClasses } from '@/utilitarios/juntar-classes';

import { ESTILO_CONTROLE, MolduraCampo, type PropriedadesMolduraCampo } from './moldura-campo';

type AtributosEntrada = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'id' | 'name' | 'aria-invalid' | 'className' | 'value' | 'defaultValue' | 'onChange'
>;

interface PropriedadesCampoMascarado extends PropriedadesMolduraCampo, AtributosEntrada {
  /** O que a máscara mostra agora (o pai guarda o valor). */
  readonly texto: string;
  /** Recebe o que o campo ficou com a digitação, antes de reformatar. */
  readonly aoDigitar: (bruto: string) => void;
  /** Dinheiro: o cursor fica sempre no fim, porque se digita da direita para a esquerda. */
  readonly cursorNoFim?: boolean;
  readonly referencia?: RefObject<HTMLInputElement | null>;
}

/**
 * Campo com máscara. Depois de reformatar, o cursor volta para logo depois do mesmo dígito (digitar,
 * colar e apagar no meio do texto não o jogam para o fim). O leitor de tela ouve o valor formatado.
 */
export function CampoMascarado({
  rotulo,
  nome,
  dica,
  erro,
  className,
  texto,
  aoDigitar,
  cursorNoFim,
  referencia,
  ...entrada
}: PropriedadesCampoMascarado) {
  const interna = useRef<HTMLInputElement>(null);
  const campo = referencia === undefined ? interna : referencia;
  const digitosAntes = useRef<number | null>(null);
  const [, redesenhar] = useReducer(() => ({}), {});

  useLayoutEffect(() => {
    if (digitosAntes.current !== null) {
      const posicao = cursorNoFim ? texto.length : posicaoAposDigitos(texto, digitosAntes.current);
      (campo.current as HTMLInputElement).setSelectionRange(posicao, posicao);
      digitosAntes.current = null;
    }
  });

  function aoMudar(evento: ChangeEvent<HTMLInputElement>) {
    const { value, selectionStart } = evento.target;
    digitosAntes.current = value.slice(0, selectionStart as number).replace(/\D/g, '').length;
    aoDigitar(value);
    // Texto igual ao de antes (apagou só um separador): sem novo desenho o cursor iria para o fim.
    redesenhar();
  }

  return (
    <MolduraCampo rotulo={rotulo} nome={nome} dica={dica} erro={erro} className={className}>
      {(ligacao) => (
        <input
          {...ligacao}
          ref={campo}
          className={juntarClasses('min-h-12', ESTILO_CONTROLE)}
          {...entrada}
          value={texto}
          onChange={aoMudar}
        />
      )}
    </MolduraCampo>
  );
}

type PropriedadesMascara = Omit<PropriedadesCampoMascarado, 'texto' | 'aoDigitar' | 'cursorNoFim'> & {
  /** Sem `valor`, o campo guarda o que foi digitado (parte de `valorInicial`). */
  readonly valor?: string;
  readonly valorInicial?: string;
  readonly aoMudar?: (texto: string) => void;
};

/** Texto da máscara guardado no campo quando o formulário não o controla. */
function useTextoMascarado(
  mascara: (bruto: string, anterior: string) => string,
  { valor, valorInicial = '', aoMudar }: Pick<PropriedadesMascara, 'valor' | 'valorInicial' | 'aoMudar'>,
) {
  const [interno, setInterno] = useState(() => mascara(valorInicial, ''));
  const texto = valor === undefined ? interno : mascara(valor, '');
  return {
    texto,
    aoDigitar(bruto: string) {
      const novo = mascara(bruto, texto);
      setInterno(novo);
      aoMudar?.(novo);
    },
  };
}

/** Campo de texto com uma máscara fixa e os atributos de teclado dela. */
function campoComMascara(
  mascara: (bruto: string) => string,
  atributos: AtributosEntrada & { readonly type?: string },
) {
  return function CampoComMascara({ valor, valorInicial, aoMudar, ...resto }: PropriedadesMascara) {
    const estado = useTextoMascarado(mascara, { valor, valorInicial, aoMudar });
    return <CampoMascarado {...atributos} {...resto} {...estado} />;
  };
}

/** WhatsApp ou telefone: `(00) 00000-0000` ou `(00) 0000-0000`. */
export const CampoTelefone = campoComMascara(mascararTelefone, {
  type: 'tel',
  inputMode: 'tel',
  autoComplete: 'tel-national',
  placeholder: '(00) 00000-0000',
});

/** CEP: `00000-000`. */
export const CampoCep = campoComMascara(mascararCep, {
  inputMode: 'numeric',
  autoComplete: 'postal-code',
  placeholder: '00000-000',
});

/** CPF: `000.000.000-00`. Quem o usa decide onde o texto fica (aqui nunca é guardado). */
export const CampoCpf = campoComMascara(mascararCpf, {
  inputMode: 'numeric',
  autoComplete: 'off',
  placeholder: '000.000.000-00',
});

type PropriedadesCampoDinheiro = Omit<PropriedadesMascara, 'valorInicial'>;

/**
 * Dinheiro: `R$ 0,00`, digitado da direita para a esquerda. Fala com o formulário em texto de reais
 * (`12,34`), que ele já converte em centavos inteiros; o valor oficial continua sendo o do servidor.
 */
export function CampoDinheiro({ valor = '', aoMudar, ...resto }: PropriedadesCampoDinheiro) {
  const texto = mascaraDoTextoReais(valor);
  return (
    <CampoMascarado
      inputMode="numeric"
      autoComplete="off"
      placeholder="R$ 0,00"
      {...resto}
      texto={texto}
      cursorNoFim
      aoDigitar={(bruto) => aoMudar?.(textoReaisDaMascara(mascararDinheiro(bruto)))}
    />
  );
}
