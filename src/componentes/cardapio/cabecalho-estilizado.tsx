import type { CSSProperties, ReactNode } from 'react';

import { ImagemArmazenada } from '@/componentes/base/imagem-armazenada';
import type { EstiloCabecalho, PadraoFundo } from '@/contratos';
import { classePadraoFundo } from '@/tema/padroes-fundo';
import { juntarClasses } from '@/utilitarios/juntar-classes';

/** `pagina`: tamanho do cardápio no celular. `previa`: miniatura do painel e do simulador. */
export type EscalaCabecalho = 'pagina' | 'previa';

interface PropriedadesCabecalhoEstilizado {
  readonly estilo: EstiloCabecalho;
  readonly escala: EscalaCabecalho;
  readonly nome: string;
  /** Texto da situação (ex.: "Aberta agora"). */
  readonly situacao: string;
  readonly logoUrl: string | null;
  /** Sem logo, a prévia mostra a inicial do nome; o cardápio não mostra nada. */
  readonly inicialSemLogo?: boolean;
  readonly capaUrl: string | null;
  readonly padraoFundo: PadraoFundo;
  /** O cardápio tem um só `h1`; nas prévias o nome é um parágrafo. */
  readonly nomeEhTitulo?: boolean;
}

interface Medidas {
  readonly logo: string;
  readonly nome: string;
  readonly situacao: string;
  readonly alturaCapa: string;
  readonly alturaHero: string;
  readonly pad: string;
}

const MEDIDAS: Readonly<Record<EscalaCabecalho, Medidas>> = {
  pagina: {
    logo: 'size-20',
    nome: 'text-3xl font-extrabold',
    situacao: 'px-3 py-1 text-sm',
    alturaCapa: 'aspect-video max-h-72',
    alturaHero: 'h-80',
    pad: 'px-4',
  },
  previa: {
    logo: 'size-12',
    nome: 'text-base font-extrabold',
    situacao: 'px-2.5 py-0.5 text-[11px]',
    alturaCapa: 'h-20',
    alturaHero: 'h-36',
    pad: 'px-3',
  },
};

/** Tamanho do logo no estilo compacto, onde ele divide a linha com o nome. */
const LOGO_COMPACTO: Readonly<Record<EscalaCabecalho, string>> = { pagina: 'size-10', previa: 'size-8' };

/** O nome no estilo compacto cabe numa linha só da barra baixa (cortado com reticências). */
const NOME_COMPACTO: Readonly<Record<EscalaCabecalho, string>> = {
  pagina: 'text-lg font-extrabold',
  previa: 'text-sm font-extrabold',
};

interface PropriedadesLogo {
  readonly logoUrl: string | null;
  readonly nome: string;
  readonly inicial: boolean;
  readonly tamanho: string;
  readonly className?: string;
}

function Logo({ logoUrl, nome, inicial, tamanho, className }: PropriedadesLogo) {
  if (logoUrl === null && !inicial) return null;
  return (
    <div
      className={juntarClasses(
        'grid shrink-0 place-items-center overflow-hidden rounded-full bg-white p-1 text-neutral-900 shadow-md',
        tamanho,
        className,
      )}
    >
      {logoUrl === null ? (
        <span aria-hidden="true" className="font-titulo text-lg font-extrabold">
          {nome.charAt(0).toUpperCase()}
        </span>
      ) : (
        <ImagemArmazenada
          url={logoUrl}
          descricao={`Logo de ${nome}`}
          lado={80}
          ajuste="contida"
          carregamento="eager"
          className="rounded-full"
        />
      )}
    </div>
  );
}

function Situacao({
  texto,
  classe,
  className = 'bg-principal-contraste/15',
}: {
  texto: string;
  classe: string;
  className?: string;
}) {
  return (
    <p className={juntarClasses('rounded-full font-semibold', classe, className)}>
      {texto}
    </p>
  );
}

/** Fundo sem foto: o padrão da RF35 na cor de contraste, sobre a cor da loja. */
const ESTILO_PADRAO_NA_COR: CSSProperties & Record<string, string> = {
  '--cor-padrao': 'color-mix(in srgb, var(--cor-principal-contraste) 14%, transparent)',
  '--cor-fundo': 'var(--cor-principal)',
  backgroundColor: 'transparent',
};

interface PropriedadesAreaCapa {
  readonly capaUrl: string | null;
  readonly padraoFundo: PadraoFundo;
  readonly nome: string;
  readonly className: string;
  readonly classeFoto?: string;
  readonly children?: ReactNode;
}

/** A foto de capa cobrindo a área; sem foto, a cor da loja com o padrão de fundo. */
function AreaCapa({ capaUrl, padraoFundo, className, classeFoto, children }: PropriedadesAreaCapa) {
  return (
    <div className={juntarClasses('relative overflow-hidden bg-principal', className)}>
      {capaUrl === null ? (
        <span
          aria-hidden="true"
          style={ESTILO_PADRAO_NA_COR}
          className={juntarClasses('absolute inset-0', classePadraoFundo(padraoFundo))}
        />
      ) : (
        <ImagemArmazenada
          url={capaUrl}
          descricao=""
          lado={800}
          ajuste="cortada"
          carregamento="eager"
          className={juntarClasses('absolute inset-x-0 top-0', classeFoto)}
        />
      )}
      {children}
    </div>
  );
}

/** As peças do cabeçalho já prontas; cada estilo só as arruma de um jeito. */
interface Pecas {
  readonly estilo: EstiloCabecalho;
  readonly medidas: Medidas;
  readonly escala: EscalaCabecalho;
  readonly capa: Pick<PropriedadesAreaCapa, 'capaUrl' | 'padraoFundo' | 'nome'>;
  /** Sem `tamanho`, usa o da escala; `umaLinha` corta com reticências em vez de quebrar. */
  readonly nome: (classe: string, tamanho?: string, umaLinha?: boolean) => ReactNode;
  /** Se há logo (ou inicial) a desenhar: sem ele, nada sobe para dentro da capa. */
  readonly temLogo: boolean;
  readonly logo: (tamanho: string, className?: string) => ReactNode;
  readonly situacao: (className?: string) => ReactNode;
}

const LARGURA = 'mx-auto w-full max-w-xl';

function Compacto({ estilo, medidas, escala, nome, logo, situacao }: Pecas) {
  return (
    <header data-estilo-cabecalho={estilo} className="sticky top-0 z-20 h-14 bg-principal text-principal-contraste shadow-sm">
      <div className={juntarClasses(LARGURA, 'flex h-full items-center gap-3', medidas.pad)}>
        {logo(LOGO_COMPACTO[escala], 'p-0.5')}
        {nome('min-w-0 flex-1', NOME_COMPACTO[escala], true)}
        {situacao('shrink-0')}
      </div>
    </header>
  );
}

function Capa({ estilo, medidas, capa, nome, logo, situacao, temLogo }: Pecas) {
  return (
    <header data-estilo-cabecalho={estilo} className="text-texto">
      <AreaCapa {...capa} className={juntarClasses('w-full', medidas.alturaCapa)} />
      <div
        className={juntarClasses(
          LARGURA,
          'relative flex flex-col items-start gap-2 pb-2',
          temLogo ? '-mt-8' : 'pt-4',
          medidas.pad,
        )}
      >
        {logo(medidas.logo, 'relative ring-4 ring-fundo')}
        {nome('')}
        {situacao('bg-principal text-principal-contraste')}
      </div>
    </header>
  );
}

function Cartao({ estilo, medidas, escala, capa, nome, logo, situacao }: Pecas) {
  return (
    <header data-estilo-cabecalho={estilo} className="text-texto">
      <AreaCapa {...capa} className={juntarClasses('w-full', medidas.alturaCapa)} />
      <div className={juntarClasses(LARGURA, '-mt-8', medidas.pad)}>
        <div className="relative flex items-center gap-3 rounded-3xl bg-superficie p-4 shadow-lg ring-1 ring-borda">
          {logo(escala === 'pagina' ? 'size-16' : 'size-10', 'shadow-sm ring-1 ring-borda')}
          <div className="flex min-w-0 flex-col items-start gap-1.5">
            {nome('')}
            {situacao('bg-principal text-principal-contraste')}
          </div>
        </div>
      </div>
    </header>
  );
}

/** Foto alta que sobe devagar; o gradiente escuro na base garante o contraste do texto sobre ela. */
function Parallax({ estilo, medidas, capa, nome, logo, situacao }: Pecas) {
  const comFoto = capa.capaUrl !== null;
  return (
    <header data-estilo-cabecalho={estilo} className="text-principal-contraste">
      <AreaCapa {...capa} className={juntarClasses('w-full', medidas.alturaHero)} classeFoto="capa-parallax h-[130%]!">
        {comFoto && (
          <span
            aria-hidden="true"
            data-escurecimento
            className="absolute inset-0 bg-linear-to-t from-black/75 via-black/30 to-transparent"
          />
        )}
        <div
          className={juntarClasses(
            LARGURA,
            'absolute inset-x-0 bottom-0 flex items-end gap-3 pb-4',
            medidas.pad,
            comFoto && 'text-white',
          )}
        >
          {logo(medidas.logo)}
          <div className="flex min-w-0 flex-col items-start gap-1.5">
            {nome('')}
            {situacao(comFoto ? 'bg-black/45' : undefined)}
          </div>
        </div>
      </AreaCapa>
    </header>
  );
}

function Toldo({ estilo, medidas, nome, logo, situacao }: Pecas) {
  return (
    <header data-estilo-cabecalho={estilo} className="borda-toldo bg-principal text-principal-contraste">
      <div className={juntarClasses(LARGURA, 'flex items-center gap-4 pt-8 pb-6', medidas.pad)}>
        {logo(medidas.logo)}
        <div className="flex min-w-0 flex-col items-start gap-2">
          {nome('')}
          {situacao()}
        </div>
      </div>
    </header>
  );
}

const ARRUMACAO: Readonly<Record<EstiloCabecalho, (pecas: Pecas) => ReactNode>> = {
  toldo: Toldo,
  capa: Capa,
  compacto: Compacto,
  cartao: Cartao,
  parallax: Parallax,
};

/**
 * Cabeçalho do cardápio nos cinco estilos do RF36. Um componente só serve o cardápio, a prévia
 * do painel e o simulador do site: o resto da página não muda com o estilo. As cores vêm todas
 * de `--cor-principal` (RNF07).
 */
export function CabecalhoEstilizado(props: PropriedadesCabecalhoEstilizado) {
  const { estilo, escala } = props;
  const medidas = MEDIDAS[escala];
  const Nome = props.nomeEhTitulo === true ? 'h1' : 'p';
  const pecas: Pecas = {
    estilo,
    medidas,
    escala,
    capa: { capaUrl: props.capaUrl, padraoFundo: props.padraoFundo, nome: props.nome },
    temLogo: props.logoUrl !== null || props.inicialSemLogo === true,
    nome: (classe, tamanho = medidas.nome, umaLinha = false) => (
      <Nome
        className={juntarClasses(
          'font-titulo leading-tight',
          umaLinha ? 'truncate' : 'text-balance break-words',
          tamanho,
          classe,
        )}
      >
        {props.nome}
      </Nome>
    ),
    logo: (tamanho, className) => (
      <Logo
        logoUrl={props.logoUrl}
        nome={props.nome}
        inicial={props.inicialSemLogo === true}
        tamanho={tamanho}
        className={className}
      />
    ),
    situacao: (className) => <Situacao texto={props.situacao} classe={medidas.situacao} className={className} />,
  };
  return ARRUMACAO[estilo](pecas);
}
