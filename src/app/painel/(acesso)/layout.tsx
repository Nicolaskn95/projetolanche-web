import Link from 'next/link';

/** Moldura das telas sem sessão (entrar, cadastro e, na F3, as de senha). */
export default function LayoutAcesso({ children }: LayoutProps<'/painel'>) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto w-full max-w-xl px-4 pt-6 md:px-8 md:pt-10">
        <Link
          href="/"
          className="font-titulo text-lg font-bold focus-visible:rounded-sm focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-texto"
        >
          Cardápio digital
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-4 py-10 md:px-8 md:py-14">
        {children}
      </main>
    </div>
  );
}
