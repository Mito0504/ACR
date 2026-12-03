"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Galería horizontal con imán y flechas, como las de apple.com: se desliza con
 * el dedo o el trackpad, y las flechas avanzan casi una pantalla. Las flechas
 * se apagan en los extremos y la barra fina muestra cuánto falta.
 */
export function Desliz({ children, etiqueta, className = "" }: { children: React.ReactNode; etiqueta: string; className?: string }) {
  const pista = useRef<HTMLDivElement>(null);
  const [estado, setEstado] = useState({ inicio: true, fin: false, avance: 0, visible: 1 });

  const medir = useCallback(() => {
    const el = pista.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setEstado({
      inicio: el.scrollLeft <= 2,
      fin: el.scrollLeft >= max - 2,
      avance: max > 0 ? el.scrollLeft / max : 0,
      visible: el.scrollWidth > 0 ? el.clientWidth / el.scrollWidth : 1,
    });
  }, []);

  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    el.addEventListener("scroll", medir, { passive: true });
    return () => { ro.disconnect(); el.removeEventListener("scroll", medir); };
  }, [medir]);

  const mover = (dir: 1 | -1) => {
    const el = pista.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: reduce ? "auto" : "smooth" });
  };

  const todo = estado.visible >= 0.999;
  return (
    <div className={`desliz ${className}`}>
      <div ref={pista} className="desliz-pista" role="group" aria-label={etiqueta} tabIndex={0}>
        {children}
      </div>
      {!todo && (
        <div className="desliz-controles">
          <div className="desliz-barra" aria-hidden>
            <span style={{ width: `${Math.max(8, estado.visible * 100)}%`, transform: `translateX(${estado.avance * (100 / Math.max(estado.visible, 0.08) - 100)}%)` }} />
          </div>
          <button type="button" className="desliz-boton" onClick={() => mover(-1)} disabled={estado.inicio} aria-label="Anterior">
            <ChevronLeft size={18} aria-hidden />
          </button>
          <button type="button" className="desliz-boton" onClick={() => mover(1)} disabled={estado.fin} aria-label="Siguiente">
            <ChevronRight size={18} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
