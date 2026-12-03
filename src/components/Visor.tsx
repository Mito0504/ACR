"use client";

import { Maximize2, Minus, Plus, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ImageRef } from "@/lib/types";
import { CapaTeselas } from "./Teselas";

const MIN = 1;
const MAX = 8;

/**
 * Visor de imágenes con zoom: rueda o pellizco para acercar en el punto
 * señalado, arrastre para recorrer, doble clic para alternar y teclado
 * (+, −, 0, flechas, Escape). Se abre a pantalla completa sobre la ficha.
 */
type VisibleImage = Pick<ImageRef, "url" | "alt" | "credit">;

export function Visor({ image, title, children }: { image: VisibleImage; title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={trigger} type="button" onClick={() => setOpen(true)} className="group relative block w-full cursor-zoom-in" aria-label={`Ampliar «${title}»`}>
        {children}
        <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-[2px] bg-ink/80 px-3 py-1.5 font-sans text-xs text-paper opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          <Maximize2 size={13} aria-hidden /> Ampliar
        </span>
      </button>
      {open &&
        createPortal(
        <VisorDialog
          image={image}
          title={title}
          onClose={() => {
            setOpen(false);
            trigger.current?.focus();
          }}
        />,
          document.body,
        )}
    </>
  );
}

function VisorDialog({ image, title, onClose }: { image: VisibleImage; title: string; onClose: () => void }) {
  const dialog = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const view = useRef({ scale: 1, x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const [transform, setTransform] = useState("");
  const [dragging, setDragging] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; scale: number } | null>(null);

  const apply = useCallback(() => {
    const el = img.current;
    if (!el) return;
    const { scale: s, x, y } = view.current;
    // La imagen está centrada con left/top 50 %; el origen de la transformación es su esquina.
    el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s})`;
    el.style.transformOrigin = "50% 50%";
    setScale(s);
    setTransform(`${x},${y},${s}`);
  }, []);

  /** Ajusta la escala manteniendo fijo el punto (cx, cy) relativo al centro del escenario. */
  const zoomAt = useCallback(
    (next: number, cx = 0, cy = 0) => {
      const v = view.current;
      const s = Math.min(MAX, Math.max(MIN, next));
      const k = s / v.scale;
      v.x = cx - (cx - v.x) * k;
      v.y = cy - (cy - v.y) * k;
      v.scale = s;
      if (s === 1) {
        v.x = 0;
        v.y = 0;
      }
      apply();
    },
    [apply],
  );

  const center = (clientX: number, clientY: number) => {
    const r = stage.current!.getBoundingClientRect();
    return [clientX - r.left - r.width / 2, clientY - r.top - r.height / 2] as const;
  };

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    close.current?.focus();
    apply();
    const key = (e: KeyboardEvent) => {
      const v = view.current;
      if (e.key === "Tab") {
        const buttons = dialog.current?.querySelectorAll("button");
        if (!buttons?.length) return;
        const first = buttons[0], last = buttons[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) last.focus();
        else if (!e.shiftKey && document.activeElement === last) first.focus();
        else return;
      } else if (e.key === "Escape") onClose();
      else if (e.key === "+" || e.key === "=") zoomAt(v.scale * 1.4);
      else if (e.key === "-") zoomAt(v.scale / 1.4);
      else if (e.key === "0") zoomAt(1);
      else if (e.key.startsWith("Arrow") && v.scale > 1) {
        const d = 60;
        if (e.key === "ArrowLeft") v.x += d;
        if (e.key === "ArrowRight") v.x -= d;
        if (e.key === "ArrowUp") v.y += d;
        if (e.key === "ArrowDown") v.y -= d;
        apply();
      } else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", key);
    const el = stage.current!;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const [cx, cy] = center(e.clientX, e.clientY);
      zoomAt(view.current.scale * Math.exp(-e.deltaY * 0.0018), cx, cy);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", key);
      el.removeEventListener("wheel", wheel);
    };
  }, [apply, onClose, zoomAt]);

  const down = (e: React.PointerEvent) => {
    stage.current!.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), scale: view.current.scale };
    }
    setDragging(true);
  };
  const move = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const [cx, cy] = center((a.x + b.x) / 2, (a.y + b.y) / 2);
      zoomAt((pinch.current.scale * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.current.dist, cx, cy);
    } else if (view.current.scale > 1) {
      view.current.x += e.clientX - prev.x;
      view.current.y += e.clientY - prev.y;
      apply();
    }
  };
  const up = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (!pointers.current.size) setDragging(false);
  };

  return (
    <div ref={dialog} className="visor" role="dialog" aria-modal="true" aria-label={`Visor: ${title}`}>
      <div className="flex items-center justify-between gap-4 px-4 py-3 font-sans text-sm">
        <p className="min-w-0 truncate font-display text-xl italic">{title}</p>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => zoomAt(view.current.scale / 1.4)} className="rounded-[2px] p-2 hover:bg-white/10" aria-label="Alejar"><Minus size={18} /></button>
          <span className="w-12 text-center tnum text-xs opacity-75">{Math.round(scale * 100)} %</span>
          <button type="button" onClick={() => zoomAt(view.current.scale * 1.4)} className="rounded-[2px] p-2 hover:bg-white/10" aria-label="Acercar"><Plus size={18} /></button>
          <button type="button" onClick={() => zoomAt(1)} className="rounded-[2px] p-2 hover:bg-white/10" aria-label="Restablecer"><RotateCcw size={17} /></button>
          <button ref={close} type="button" onClick={onClose} className="ml-2 rounded-[2px] p-2 hover:bg-white/10" aria-label="Cerrar visor"><X size={20} /></button>
        </div>
      </div>
      <div
        ref={stage}
        className="visor-stage"
        data-zoomed={scale > 1 ? "" : undefined}
        data-dragging={dragging && scale > 1 ? "" : undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onDoubleClick={(e) => {
          const [cx, cy] = center(e.clientX, e.clientY);
          zoomAt(view.current.scale > 1 ? 1 : 2.5, cx, cy);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={img} src={image.url} alt={image.alt} draggable={false} />
        <CapaTeselas src={image.url} image={img} frame={stage} zoom={scale} transform={transform} />
      </div>
      <p className="px-4 py-3 font-sans text-xs opacity-70">
        Rueda o pellizco para acercar · arrastre para recorrer · doble clic para alternar{image.credit ? ` · ${image.credit}` : ""}
      </p>
    </div>
  );
}
