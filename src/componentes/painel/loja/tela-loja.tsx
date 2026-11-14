'use client';

import { useEffect, useState } from 'react';

import type { LojaPainel } from '@/contratos';
import { Botao } from '@/componentes/base/botao';
import { Girador } from '@/componentes/base/girador';
import { QuadroAviso } from '@/componentes/base/quadro-aviso';
import { obterLoja } from '@/servicos/lojas.servico';
import { useSessao } from '@/sessao/provedor-sessao';
import { mensagemDoErro } from '@/utilitarios/erros-formulario';

import { FormularioDadosLoja } from './formulario-dados-loja';
import { FormularioHorariosLoja } from './formulario-horarios-loja';

type EstadoTela =
  | { readonly situacao: 'carregando' }
  | { readonly situacao: 'falhou'; readonly mensagem: string }
  | { readonly situacao: 'pronta'; readonly loja: LojaPainel };

const CARREGANDO: EstadoTela = { situacao: 'carregando' };

function Conteudo({ estado, tentarDeNovo }: { readonly estado: EstadoTela; readonly tentarDeNovo: () => void }) {
  if (estado.situacao === 'carregando') {
    return (
      <p role="status" className="flex items-center gap-3 text-texto-suave">
        <Girador className="size-5" />
        Carregando os dados da loja…
      </p>
    );
  }
  if (estado.situacao === 'falhou') {
    return (
      <QuadroAviso titulo="Não foi possível abrir os dados da loja" texto={estado.mensagem}>
        <Botao variante="secundario" onClick={tentarDeNovo} className="self-start">
          Tentar de novo
        </Botao>
      </QuadroAviso>
    );
  }
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
      <FormularioDadosLoja loja={estado.loja} />
      <FormularioHorariosLoja inicial={estado.loja.horarios} />
    </div>
  );
}

/** Dados e horários da loja da sessão (RF23). Busca a loja ao abrir; cada parte salva sozinha. */
export function TelaLoja() {
  const { chamarAutenticado } = useSessao();
  const [estado, setEstado] = useState<EstadoTela>(CARREGANDO);
  // Um objeto novo a cada tentativa faz o efeito buscar a loja de novo.
  const [tentativa, setTentativa] = useState({});

  // Só há uma busca por vez: "Tentar de novo" só aparece depois que a anterior falhou. Resposta
  // que chega depois de sair da tela não muda nada, porque o componente já não existe.
  useEffect(() => {
    chamarAutenticado(obterLoja).then(
      (loja) => setEstado({ situacao: 'pronta', loja }),
      (erro: unknown) => setEstado({ situacao: 'falhou', mensagem: mensagemDoErro(erro) }),
    );
  }, [chamarAutenticado, tentativa]);

  function tentarDeNovo() {
    setEstado(CARREGANDO);
    setTentativa({});
  }

  return (
    <section className="flex flex-col gap-8">
      <div className="flex max-w-2xl flex-col gap-2">
        <h1 className="font-titulo text-3xl leading-tight font-bold tracking-tight md:text-4xl">
          Sua loja
        </h1>
        <p className="text-lg leading-relaxed text-texto-suave">
          Como o cliente fala com você, onde a loja fica e quando ela atende.
        </p>
      </div>
      <Conteudo estado={estado} tentarDeNovo={tentarDeNovo} />
    </section>
  );
}
