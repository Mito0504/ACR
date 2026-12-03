"use client";

import { Maximize2, Minus, Plus, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ImageRef } from "@/lib/types";
import { CapaTeselas } from "./Teselas";

const MIN = 1;
const MAX = 8;
const initialView = { scale: 1, x: 0, y: 0 };
const limitScale = (scale: number) => Math.min(MAX, Math.max(MIN, scale));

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
        <span className="visor-abrir pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-[2px] bg-ink/80 px-3 py-1.5 font-sans text-xs text-paper opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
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
  const surface = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const view = useRef({ ...initialView });
  const [camera, setCamera] = useState(initialView);
  const [dragging, setDragging] = useState(false);
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const { scale, x, y } = camera;
  const transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;

  const apply = useCallback(() => {
    const photo = img.current, area = stage.current;
    if (!photo || !area) return;
    const v = view.current;
    const maxX = Math.max(0, (photo.clientWidth * v.scale - area.clientWidth) / 2);
    const maxY = Math.max(0, (photo.clientHeight * v.scale - area.clientHeight) / 2);
    v.x = Math.max(-maxX, Math.min(maxX, v.x));
    v.y = Math.max(-maxY, Math.min(maxY, v.y));
    setCamera({ ...v });
  }, []);

  /** Ajusta la escala manteniendo fijo el punto (cx, cy) relativo al centro del escenario. */
  const zoomAt = useCallback(
    (next: number, cx = 0, cy = 0) => {
      const v = view.current;
      const s = limitScale(next);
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

  const center = useCallback((clientX: number, clientY: number) => {
    const r = stage.current!.getBoundingClientRect();
    return [clientX - r.left - r.width / 2, clientY - r.top - r.height / 2] as const;
  }, []);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    close.current?.focus({ preventScroll: true });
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
    let previousTouch: { x: number; y: number; distance: number } | null = null;
    type Tap = { x: number; y: number; at: number };
    let tapStart: Tap | null = null;
    let lastTap: Tap | null = null;
    const touch = (event: TouchEvent) => {
      // Safari puede ampliar la página durante un pellizco. El gesto pertenece al visor.
      if (event.cancelable) event.preventDefault();
      const a = event.touches[0], b = event.touches[1];
      if (event.type === "touchcancel" || !a) {
        if (event.type === "touchend" && tapStart && event.timeStamp - tapStart.at < 300) {
          if (lastTap && event.timeStamp - lastTap.at < 320 && Math.hypot(tapStart.x - lastTap.x, tapStart.y - lastTap.y) < 28) {
            zoomAt(view.current.scale > 1 ? 1 : 2.5, tapStart.x, tapStart.y);
            lastTap = null;
          } else lastTap = { ...tapStart, at: event.timeStamp };
        } else lastTap = null;
        tapStart = previousTouch = null;
        setDragging(false);
        return;
      }

      const [x, y] = center(b ? (a.clientX + b.clientX) / 2 : a.clientX, b ? (a.clientY + b.clientY) / 2 : a.clientY);
      const distance = b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0;
      if (b) tapStart = lastTap = null;
      else if (event.type === "touchstart") tapStart = { x, y, at: event.timeStamp };
      if (event.type === "touchmove" && previousTouch) {
        if (tapStart && Math.hypot(x - tapStart.x, y - tapStart.y) > 10) tapStart = null;
        const v = view.current;
        if (distance && previousTouch.distance) {
          const scale = limitScale(v.scale * distance / previousTouch.distance);
          const ratio = scale / v.scale;
          v.x = x - (previousTouch.x - v.x) * ratio;
          v.y = y - (previousTouch.y - v.y) * ratio;
          v.scale = scale;
          apply();
        } else if (!b && !previousTouch.distance && v.scale > 1) {
          v.x += x - previousTouch.x;
          v.y += y - previousTouch.y;
          apply();
        }
      }
      previousTouch = { x, y, distance };
      setDragging(true);
    };
    const touchEvents = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
    for (const event of touchEvents) el.addEventListener(event, touch, { passive: false });
    el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("resize", apply);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", key);
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("resize", apply);
      for (const event of touchEvents) el.removeEventListener(event, touch);
    };
  }, [apply, center, onClose, zoomAt]);

  const down = (e: React.PointerEvent) => {
    if (e.pointerType === "touch" || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    setDragging(true);
  };
  const move = (e: React.PointerEvent) => {
    const prev = pointer.current;
    if (prev?.id !== e.pointerId) return;
    pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    if (view.current.scale > 1) {
      view.current.x += e.clientX - prev.x;
      view.current.y += e.clientY - prev.y;
      apply();
    }
  };
  const up = (e: React.PointerEvent) => {
    if (pointer.current?.id !== e.pointerId) return;
    pointer.current = null;
    setDragging(false);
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
        onLostPointerCapture={up}
        onDoubleClick={(e) => {
          const [cx, cy] = center(e.clientX, e.clientY);
          zoomAt(view.current.scale > 1 ? 1 : 2.5, cx, cy);
        }}
      >
        <div ref={surface} className="visor-imagen" style={{ transform }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={img} src={image.url} alt={image.alt} draggable={false} />
          <CapaTeselas src={image.url} image={img} surface={surface} viewport={stage} zoom={scale} transform={transform} />
        </div>
      </div>
      <p className="px-4 py-3 font-sans text-xs opacity-70">
        Rueda o pellizco para acercar · arrastre para recorrer · doble toque o clic para alternar{image.credit ? ` · ${image.credit}` : ""}
      </p>
    </div>
  );
}
