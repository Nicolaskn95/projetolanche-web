import { ImagemArmazenada } from '@/componentes/base/imagem-armazenada';
import type { LojaPublica } from '@/contratos';

/** Lado do logo, em pixels, reservado antes de a imagem chegar. */
const LADO_LOGO = 72;

/**
 * Cabeçalho do cardápio: a fachada da loja na cor dela (RF12), com o logo, o nome e se está
 * aberta agora. Segue `recebendoPedidos`, pronto da API (RF20, RF23): loja pausada ou sem endereço
 * não diz "Aberta agora"; a tela não recalcula o horário. A borda
 * de baixo imita um toldo de lanchonete (`.borda-toldo`, em `globals.css`).
 */
export function CabecalhoLoja({ loja }: { readonly loja: LojaPublica }) {
  return (
    <header className="borda-toldo bg-principal text-principal-contraste">
      <div className="mx-auto flex w-full max-w-xl items-center gap-4 px-4 pt-8 pb-6">
        {loja.logoUrl && (
          <div className="size-18 shrink-0 overflow-hidden rounded-full bg-white p-1 shadow-md">
            <ImagemArmazenada
              url={loja.logoUrl}
              descricao={`Logo de ${loja.nome}`}
              lado={LADO_LOGO}
              ajuste="contida"
              carregamento="eager"
              className="rounded-full"
            />
          </div>
        )}
        <div className="flex min-w-0 flex-col items-start gap-2">
          <h1 className="font-titulo text-3xl leading-tight font-extrabold tracking-tight text-balance">
            {loja.nome}
          </h1>
          <SituacaoLoja aberta={loja.recebendoPedidos} />
        </div>
      </div>
    </header>
  );
}

/** Se a loja está aberta agora, escrito por extenso: não depende de cor nem de ícone. */
function SituacaoLoja({ aberta }: { readonly aberta: boolean }) {
  return (
    <p className="rounded-full bg-principal-contraste/15 px-3 py-1 text-sm font-semibold">
      {aberta ? 'Aberta agora' : 'Fechada agora'}
    </p>
  );
}
