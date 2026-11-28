import type { CSSProperties } from "react";

/**
 * Se ejecuta antes del primer pintado: marca el documento para que los bloques
 * con entrada animada empiecen ocultos (ver components/Motion y globals.css).
 * Sin este script, o sin JavaScript, todo se muestra de inmediato.
 */
export const motionScript = `document.documentElement.classList.add("motion")`;

/** Bloques que aparecen con una entrada animada al llegar a la pantalla. */
export const REVEAL_SELECTOR = "[data-reveal], .wiki-content > h2, .wiki-content > figure";

/** Nombre de la transición compartida entre la miniatura de una obra y su imagen principal. */
export const pieceTransition = (id: string) => `obra-${id}`;

/** Orden dentro de una coreografía de entrada (retardo escalonado en CSS). */
export const step = (i: number) => ({ "--i": i }) as CSSProperties;
