"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Motor de movimiento ligado al desplazamiento, para todos los navegadores
 * (no depende de animation-timeline). Escribe en cada elemento marcado una
 * variable --p entre 0 y 1; el CSS decide qué hacer con ella. Así el
 * movimiento sigue al dedo o a la rueda del ratón, sin retrasos.
 *
 *   data-fx="sello"    0 arriba → 1 cuando el bloque salió de la pantalla
 *   data-fx="entrada"  0 al asomar por abajo → 1 al llegar a un 80 % de la altura
 *   data-fx="salida"   0 con el elemento arriba → 1 cuando se fue
 *   data-fx="carril"   sección fija que desplaza su pista en horizontal
 *   data-cuenta="123"  número que sube al aparecer
 *
 * Además oculta la cabecera al bajar y la devuelve al subir.
 * Con «reducir movimiento» no hace nada: todo queda en su estado final.
 */
export function ScrollFx() {
  const pathname = usePathname();

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-reducedMotion");
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-fx]"));
    const rails = els.filter((e) => e.dataset.fx === "carril");
    const masthead = document.querySelector<HTMLElement>(".masthead");
    let frame = 0;
    let lastY = scrollY;

    const clamp = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

    const layoutRails = () => {
      for (const rail of rails) {
        const track = rail.querySelector<HTMLElement>("[data-pista]");
        if (!track) continue;
        if (reduce || innerWidth < 768) {
          rail.style.height = "";
          track.style.transform = "";
          continue;
        }
        const distance = Math.max(0, track.scrollWidth - track.clientWidth);
        rail.dataset.distancia = String(distance);
        rail.style.height = `${distance + innerHeight}px`;
      }
    };

    const update = () => {
      frame = 0;
      const vh = innerHeight;
      for (const el of els) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) continue;
        let p = 0;
        switch (el.dataset.fx) {
          case "sello":
          case "salida":
            p = clamp(-r.top / Math.max(1, r.height));
            break;
          case "entrada":
            p = clamp((vh - r.top) / (vh * 0.8));
            break;
          case "carril": {
            const distance = Number(el.dataset.distancia || 0);
            p = clamp(-r.top / Math.max(1, r.height - vh));
            const track = el.querySelector<HTMLElement>("[data-pista]");
            if (track && distance > 0) track.style.transform = `translate3d(${(-p * distance).toFixed(1)}px,0,0)`;
            break;
          }
        }
        el.style.setProperty("--p", p.toFixed(4));
      }
      // Cabecera: se retira al bajar y vuelve al subir.
      if (masthead) {
        const y = scrollY, dy = y - lastY;
        if (y < 140 || dy < -4) masthead.removeAttribute("data-oculta");
        else if (dy > 6 && !document.querySelector(".masthead-dropdown[data-open]")) masthead.setAttribute("data-oculta", "");
        lastY = y;
      }
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    const onResize = () => { layoutRails(); onScroll(); };

    // Contadores: suben con una curva de salida al entrar en pantalla, una sola vez.
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        io.unobserve(el);
        const target = Number(el.dataset.cuenta || 0);
        if (reduce) { el.textContent = target.toLocaleString("es-CR"); continue; }
        const t0 = performance.now(), dur = 1400;
        const tick = (t: number) => {
          const k = Math.min(1, (t - t0) / dur), eased = 1 - Math.pow(2, -10 * k);
          el.textContent = Math.round(target * (k === 1 ? 1 : eased)).toLocaleString("es-CR");
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.6 });
    document.querySelectorAll<HTMLElement>("[data-cuenta]").forEach((el) => {
      if (!reduce) el.textContent = "0";
      io.observe(el);
    });

    if (reduce) {
      for (const el of els) el.style.setProperty("--p", el.dataset.fx === "entrada" ? "1" : "0");
      return () => io.disconnect();
    }
    layoutRails();
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize);
    // Las obras del carril tienen ancho natural: al cargar cada imagen cambia el recorrido.
    const ro = new ResizeObserver(() => onResize());
    for (const rail of rails) rail.querySelectorAll("[data-pista] > *").forEach((n) => ro.observe(n));
    const fonts = document.fonts?.ready.then(() => onResize());
    void fonts;
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      ro.disconnect();
      cancelAnimationFrame(frame);
      io.disconnect();
      masthead?.removeAttribute("data-oculta");
    };
  }, [pathname]);

  return null;
}
