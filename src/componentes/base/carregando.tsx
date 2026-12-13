import { juntarClasses } from '@/utilitarios/juntar-classes';

import { Girador } from './girador';

interface PropriedadesCarregando {
  /** O que está carregando, para o leitor de tela (ex: "Carregando os pedidos…"). */
  readonly texto: string;
  readonly className?: string;
}

/**
 * Espera de uma tela ou seção inteira: o ícone do PagMenu vira um lanche e volta a ser o ícone, com "Carregando..."
 * no próprio desenho. Só aparece depois de um instante, para uma resposta rápida não piscar. Quem pede menos
 * movimento vê o texto, sem a animação, que é do arquivo e não obedece ao CSS. Esperas pequenas (botões, campos)
 * usam o `Girador`.
 */
export function Carregando({ texto, className }: PropriedadesCarregando) {
  return (
    <div role="status" className={juntarClasses('surgir-depois flex justify-center py-6', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG animado: não há o que otimizar */}
      <img src="/marca/carregando.svg" alt="" width={640} height={470} className="h-auto w-72 max-w-full motion-reduce:hidden md:w-80" />
      <p className="sr-only items-center gap-3 text-texto-suave motion-reduce:not-sr-only motion-reduce:flex">
        <Girador className="size-5" />
        {texto}
      </p>
    </div>
  );
}
