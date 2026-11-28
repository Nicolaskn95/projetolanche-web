'use client';

import { type ReactNode, useState } from 'react';

import { type Plano, type SalvarPlanoEntrada, salvarPlanoEntradaSchema } from '@/contratos';
import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { CampoTexto } from '@/componentes/base/campo-texto';
import { useEnvioFormulario } from '@/ganchos/use-envio-formulario';
import { useSessao } from '@/sessao/provedor-sessao';
import { limparTextoReais } from '@/utilitarios/dinheiro';
import { entradaDoPlano, textosDoPlano } from '@/utilitarios/planos';

/** Os campos, na ordem da tela (o foco vai para o primeiro com erro). */
const CAMPOS = ['nome', 'valorMensal'] as const;

interface PropriedadesFormularioPlano {
  /** Nome do formulário para o leitor de tela (ex: "Novo plano", "Editar Básico"). */
  readonly nome: string;
  readonly rotuloBotao: string;
  /** O plano que o formulário edita; sem ele, os campos começam vazios. */
  readonly plano?: Plano;
  /** Chama a rota que grava o plano, com o token da sessão. */
  readonly salvar: (tokenAcesso: string, entrada: SalvarPlanoEntrada) => Promise<Plano>;
  /** Ao lado do botão de salvar (ex: "Cancelar"). */
  readonly children?: ReactNode;
  /** O primeiro campo recebe o foco ao aparecer. */
  readonly focarAoAbrir: boolean;
  readonly aoConcluir: (plano: Plano) => void;
}

/**
 * Nome e valor mensal de um plano (RF31), para criar ou editar. O valor é digitado em reais e vai em
 * centavos. Valida pelo contrato antes de enviar e mostra cada erro da API no seu campo.
 */
export function FormularioPlano({
  nome,
  rotuloBotao,
  plano,
  salvar,
  focarAoAbrir,
  aoConcluir,
  children,
}: PropriedadesFormularioPlano) {
  const { chamarAutenticado } = useSessao();
  const [inicial] = useState(() => textosDoPlano(plano));
  const [valor, setValor] = useState(inicial.valorMensal);
  const { erros, enviando, aoEnviar, limparAvisos } = useEnvioFormulario<SalvarPlanoEntrada, Plano>({
    esquema: salvarPlanoEntradaSchema,
    campos: CAMPOS,
    montarEntrada: entradaDoPlano,
    enviar: (entrada) => chamarAutenticado((token) => salvar(token, entrada)),
    aoConcluir,
  });

  return (
    <form noValidate aria-label={nome} onSubmit={(evento) => void aoEnviar(evento)} className="flex flex-col gap-4">
      <AvisoErro mensagem={erros.geral} />
      <CampoTexto
        rotulo="Nome do plano"
        nome="nome"
        required
        maxLength={60}
        autoComplete="off"
        defaultValue={inicial.nome}
        autoFocus={focarAoAbrir}
        erro={erros.campos.nome}
      />
      <CampoTexto
        rotulo="Valor mensal"
        nome="valorMensal"
        required
        inputMode="decimal"
        autoComplete="off"
        placeholder="49,90"
        dica="Em reais, cobrado por mês."
        value={valor}
        onChange={(evento) => {
          limparAvisos();
          setValor(limparTextoReais(evento.target.value));
        }}
        erro={erros.campos.valorMensal}
      />
      <div className="flex flex-wrap gap-2">
        <Botao type="submit" textoCarregando={enviando ? 'Salvando…' : undefined} className="min-h-12">
          {rotuloBotao}
        </Botao>
        {children}
      </div>
    </form>
  );
}
