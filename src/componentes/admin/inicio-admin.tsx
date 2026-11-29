import Link from 'next/link';

import { MetricasDaPlataforma } from './metricas-da-plataforma';

const ATALHOS = [
  { href: '/admin/lojas', titulo: 'Lojas', descricao: 'Veja as lojas cadastradas e a situação de cada assinatura.' },
  { href: '/admin/planos', titulo: 'Planos', descricao: 'Defina os planos e os valores da mensalidade.' },
] as const;

/** Início da administração: as métricas da plataforma (RF34) e os atalhos para o resto. */
export function InicioAdmin() {
  return (
    <div className="flex flex-col gap-10">
      <section className="flex max-w-2xl flex-col gap-3">
        <h1 className="font-titulo text-3xl leading-tight font-bold tracking-tight md:text-4xl">
          Administração da plataforma
        </h1>
        <p className="text-lg leading-relaxed text-texto-suave">
          Veja como está a plataforma e escolha o que você quer cuidar.
        </p>
      </section>
      <MetricasDaPlataforma />
      <ul className="grid gap-4 md:grid-cols-2">
        {ATALHOS.map((atalho) => (
          <li key={atalho.href}>
            <Link
              href={atalho.href}
              className="flex h-full flex-col gap-1 rounded-2xl border border-borda bg-superficie p-5 transition-colors hover:border-texto focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-texto"
            >
              <span className="font-titulo text-xl font-bold">{atalho.titulo}</span>
              <span className="text-texto-suave">{atalho.descricao}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
