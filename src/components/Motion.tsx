"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { REVEAL_SELECTOR } from "@/lib/motion";
import { elementRoots, observeContent, scanElements } from "@/lib/dom-observer";

/** Pasado este tiempo sin JavaScript, los bloques ya se mostraron sin animación (ver globals.css). */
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
    // Hidratación muy tardía: el contenido ya está a la vista, no se vuelve a ocultar.
    if (performance.now() > LATE_MS) {
      root.classList.add("motion-late");
      return;
    }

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
      if (!observed.has(el) && !el.classList.contains("is-revealed")) { observed.add(el); io.observe(el); }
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
