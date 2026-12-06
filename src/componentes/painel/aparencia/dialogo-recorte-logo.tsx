'use client';

import { type KeyboardEvent, type PointerEvent, useId, useRef, useState } from 'react';

import { AvisoErro } from '@/componentes/base/aviso-erro';
import { Botao } from '@/componentes/base/botao';
import { Folha, fecharFolha } from '@/componentes/base/folha';
import type { ErroLeituraImagem } from '@/utilitarios/comprimir-imagem';
import {
  type DimensoesImagem,
  LADO_QUADRO_RECORTE,
  limitarPosicao,
  limitarZoom,
  PASSO_TECLADO_PX,
  PASSO_ZOOM,
  type PosicaoRecorte,
  quadroDesenho,
  recortarImagem,
  ZOOM_MAXIMO,
  ZOOM_MINIMO,
} from '@/utilitarios/recorte-imagem';

interface PropriedadesDialogoRecorteLogo {
  readonly arquivo: File;
  readonly urlPrevia: string;
  readonly dimensoes: DimensoesImagem;
  readonly aoConfirmar: (recortado: File) => void;
  readonly aoCancelar: () => void;
}

interface EstadoArraste {
  readonly inicioX: number;
  readonly inicioY: number;
  readonly baseX: number;
  readonly baseY: number;
}

const DESLOCAMENTO_TECLA: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-PASSO_TECLADO_PX, 0],
  ArrowRight: [PASSO_TECLADO_PX, 0],
  ArrowUp: [0, -PASSO_TECLADO_PX],
  ArrowDown: [0, PASSO_TECLADO_PX],
};

/**
 * Diálogo de recorte quadrado do logo: permite aplicar zoom pelo controle deslizante (ou teclado)
 * e arrastar (ou usar as setas) para posicionar antes da compressão (RNF17) e do envio.
 */
export function DialogoRecorteLogo({
  arquivo,
  urlPrevia,
  dimensoes,
  aoConfirmar,
  aoCancelar,
}: PropriedadesDialogoRecorteLogo) {
  const idTitulo = useId();
  const idZoom = useId();
  const [zoom, setZoom] = useState(ZOOM_MINIMO);
  const [posicao, setPosicao] = useState<PosicaoRecorte>({ x: 0, y: 0 });
  const [recortando, setRecortando] = useState(false);
  const [erro, setErro] = useState<string>();
  const arraste = useRef<EstadoArraste | null>(null);
  const quadro = quadroDesenho(dimensoes, zoom, posicao);

  function alterarZoom(valor: number) {
    const novoZoom = limitarZoom(valor);
    setZoom(novoZoom);
    setPosicao((atual) => limitarPosicao(dimensoes, novoZoom, atual));
  }

  function iniciarArraste(evento: PointerEvent<HTMLDivElement>) {
    evento.currentTarget.setPointerCapture?.(evento.pointerId);
    arraste.current = {
      inicioX: evento.clientX,
      inicioY: evento.clientY,
      baseX: posicao.x,
      baseY: posicao.y,
    };
  }

  function moverArraste(evento: PointerEvent<HTMLDivElement>) {
    const atual = arraste.current;
    if (atual === null) return;
    setPosicao(
      limitarPosicao(dimensoes, zoom, {
        x: atual.baseX + (evento.clientX - atual.inicioX),
        y: atual.baseY + (evento.clientY - atual.inicioY),
      }),
    );
  }

  function encerrarArraste() {
    arraste.current = null;
  }

  function aoPressionarTecla(evento: KeyboardEvent<HTMLDivElement>) {
    const delta = DESLOCAMENTO_TECLA[evento.key];
    if (delta === undefined) return;
    evento.preventDefault();
    setPosicao((atual) => limitarPosicao(dimensoes, zoom, { x: atual.x + delta[0], y: atual.y + delta[1] }));
  }

  async function confirmar() {
    setErro(undefined);
    setRecortando(true);
    try {
      aoConfirmar(await recortarImagem(arquivo, dimensoes, zoom, posicao));
    } catch (falha) {
      setErro((falha as ErroLeituraImagem).message);
      setRecortando(false);
    }
  }

  return (
    <Folha idTitulo={idTitulo} aoFechar={aoCancelar}>
      <div className="flex flex-col gap-5 overflow-y-auto p-5 md:p-8">
        <div className="flex flex-col gap-1.5">
          <h2 id={idTitulo} className="font-titulo text-2xl font-extrabold tracking-tight">
            Recortar logo
          </h2>
          <p className="text-sm text-texto-suave">
            Arraste a imagem ou use as setas do teclado para centralizar o logo no quadro quadrado.
          </p>
        </div>
        <AvisoErro mensagem={erro} />
        <div
          role="group"
          tabIndex={0}
          aria-label="Área de recorte do logo. Arraste ou use as setas para posicionar."
          onPointerDown={iniciarArraste}
          onPointerMove={moverArraste}
          onPointerUp={encerrarArraste}
          onPointerCancel={encerrarArraste}
          onKeyDown={aoPressionarTecla}
          style={{ width: LADO_QUADRO_RECORTE, height: LADO_QUADRO_RECORTE }}
          className="relative mx-auto cursor-grab touch-none overflow-hidden rounded-2xl border-2 border-borda bg-fundo select-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto active:cursor-grabbing"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={urlPrevia}
            alt="Prévia do recorte do logo"
            draggable={false}
            style={{
              width: `${quadro.largura}px`,
              height: `${quadro.altura}px`,
              transform: `translate(${quadro.x}px, ${quadro.y}px)`,
            }}
            className="pointer-events-none max-h-none max-w-none"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-dashed border-white/80 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.25)]"
          />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-sm">
            <label htmlFor={idZoom} className="font-semibold">
              Zoom
            </label>
            <span className="tabular-nums text-texto-suave">{Math.round(zoom * 100)}%</span>
          </div>
          <input
            id={idZoom}
            type="range"
            min={ZOOM_MINIMO}
            max={ZOOM_MAXIMO}
            step={PASSO_ZOOM}
            value={zoom}
            onChange={(evento) => alterarZoom(Number(evento.target.value))}
            className="w-full accent-texto focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-texto"
          />
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Botao variante="secundario" onClick={fecharFolha} disabled={recortando}>
            Cancelar
          </Botao>
          <Botao onClick={() => void confirmar()} textoCarregando={recortando ? 'Recortando…' : undefined}>
            Usar recorte
          </Botao>
        </div>
      </div>
    </Folha>
  );
}
