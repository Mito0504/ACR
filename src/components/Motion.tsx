"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { REVEAL_SELECTOR } from "@/lib/motion";
import { elementRoots, observeContent, scanElements } from "@/lib/dom-observer";

/** Pasado este tiempo sin JavaScript, lo visible ya se mostró (ver globals.css) y no se vuelve a animar. */
const LATE_MS = 3500;

/**
 * Entradas al desplazarse: cada bloque marcado aparece cuando su borde
 * superior cruza el 92 % de la altura de la ventana. Los que llegan juntos
 * se escalonan. Se observan también los bloques de las páginas a las que se
 * navega en el cliente.
 */
export function Motion() {
  const pathname = usePathname();
  const firstPath = useRef(pathname);

  // Al navegar dentro del sitio la entrada la da la transición entre páginas:
  // la coreografía de la carga inicial no se repite (antes del primer pintado).
  useLayoutEffect(() => {
    if (pathname !== firstPath.current) document.documentElement.classList.add("motion-nav");
  }, [pathname]);

  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("motion")) return;
    // Hidratación tardía (móvil con red lenta): lo que ya está a la vista se
    // queda quieto, pero todo lo que está más abajo sigue apareciendo al bajar.
    const late = performance.now() > LATE_MS;

    const io = new IntersectionObserver(
      (entries) => {
        let order = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          el.style.setProperty("--reveal-order", String(Math.min(order++, 6)));
          el.classList.add("is-revealed");
          io.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );

    const observed = new WeakSet<Element>();
    const observe = (el: Element) => {
      if (observed.has(el) || el.classList.contains("is-revealed")) return;
      observed.add(el);
      if (late && el.getBoundingClientRect().top < innerHeight) el.classList.add("is-shown");
      else io.observe(el);
    };
    const scan = (node: Element) => {
      scanElements(node, REVEAL_SELECTOR, observe);
    };
    scan(document.body);
    root.classList.add("motion-ready");

    let frame = 0;
    const added = new Set<Element>();
    const disconnect = observeContent({ added: (node) => {
      added.add(node);
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        elementRoots(added).forEach(scan);
        added.clear();
      });
    }, removed: (node) => scanElements(node, "[data-reveal],h2,figure", (el) => {
      // Un h2/figure retirado ya no tiene el padre .wiki-content para comprobar el selector original.
      if (observed.has(el)) { io.unobserve(el); observed.delete(el); }
    }) });

    return () => {
      io.disconnect();
      disconnect();
      cancelAnimationFrame(frame);
      added.clear();
    };
  }, []);

  return null;
}
