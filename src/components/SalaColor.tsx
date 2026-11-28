"use client";

import { useEffect, useRef } from "react";

/**
 * Tiñe el muro de la sala con un matiz profundo de la obra: promedio de sus
 * píxeles ponderado por saturación, muy oscurecido para que acompañe sin
 * competir. Solo funciona con imágenes del propio sitio (las de otros
 * dominios no se pueden leer en un canvas); si no, el muro queda carbón.
 */
export function SalaColor({ src, children, className = "" }: { src?: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !src || !src.startsWith("/")) return;
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    let cancel = false;
    img.onload = () => {
      if (cancel) return;
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 32;
        const x = c.getContext("2d", { willReadFrequently: true });
        if (!x) return;
        x.drawImage(img, 0, 0, 32, 32);
        const p = x.getImageData(0, 0, 32, 32).data;
        let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < p.length; i += 4) {
          const max = Math.max(p[i], p[i + 1], p[i + 2]), min = Math.min(p[i], p[i + 1], p[i + 2]);
          const w = 0.15 + (max - min) / 255;
          r += p[i] * w; g += p[i + 1] * w; b += p[i + 2] * w; n += w;
        }
        const k = 0.22, base = 12;
        el.style.setProperty("--sala-tono", `rgb(${Math.round((r / n) * k + base)} ${Math.round((g / n) * k + base)} ${Math.round((b / n) * k + base)})`);
      } catch {
        /* imagen sin permiso de lectura: se queda el muro carbón */
      }
    };
    return () => { cancel = true; };
  }, [src]);
  return <div ref={ref} className={`sala ${className}`} data-fx="salida">{children}</div>;
}
