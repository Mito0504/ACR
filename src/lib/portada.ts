import { getJson, putJson } from "./storage";
import { publicViewPattern } from "./foto-rutas";

/**
 * Portada de la página de inicio, editable desde el panel: una obra (o una
 * imagen subida) a sangre, con el título en grande sobre un velo que funde la
 * imagen con el fondo. Se guarda en el almacenamiento como JSON.
 */
export interface Portada {
  /** Obra del catálogo cuya imagen ocupa la portada. */
  obra?: string;
  /** Vista del archivo fotográfico o clave de una portada anterior. Tiene prioridad sobre la obra. */
  imagen?: string;
  /** Texto alternativo de la imagen subida. */
  alt?: string;
  /** Crédito que se muestra con una imagen subida (la obra usa su propia ficha). */
  credito?: string;
  /** Título: una línea por renglón. Un renglón entre *asteriscos* va en cursiva. */
  titulo: string;
  /** Línea bajo el título, en serif y en rojo. */
  subtitulo?: string;
  /** Párrafo corto. */
  bajada?: string;
  /** Texto vertical junto al título (opcional). */
  lateral?: string;
  /** Botón principal. */
  boton?: { texto: string; enlace: string };
  /** «claro»: texto oscuro y velo del color del papel; «oscuro»: texto blanco sobre velo negro. */
  tono: "claro" | "oscuro";
  /** «serif»: Fraunces; «sans»: Figtree en versales espaciadas. */
  estilo: "serif" | "sans";
  /** Punto de la imagen que se mantiene a la vista al recortar, en porcentajes. */
  enfoque: { x: number; y: number };
  /** Mostrar las cifras de la colección bajo el texto. */
  cifras: boolean;
  actualizada?: string;
}

export const PORTADA_KEY = "config/portada.json";
export const PORTADA_PREFIJO = "portada/";

export const PORTADA_INICIAL: Portada = {
  obra: "paisaje-de-guanacaste",
  titulo: "La pinacoteca\nde Costa Rica,\n*abierta a todos*",
  subtitulo: "Pinacoteca Costarricense Electrónica",
  bajada: "Obras, artistas, técnicas y ensayos del arte costarricense, del siglo XIX a hoy.",
  boton: { texto: "Ver la colección", enlace: "/obras-por-titulo" },
  tono: "claro",
  estilo: "serif",
  enfoque: { x: 62, y: 45 },
  cifras: true,
};

const pct = (n: unknown, fallback: number) => {
  const v = Number(n);
  return Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : fallback;
};

/** Normaliza lo guardado (o lo recibido del formulario) a una portada válida. */
export function normalizarPortada(raw: Partial<Portada> | null | undefined): Portada {
  const p = raw ? { ...PORTADA_INICIAL, obra: undefined, ...raw } : PORTADA_INICIAL;
  const texto = (s: unknown, max: number) => (typeof s === "string" ? s.trim().slice(0, max) : "");
  const enlace = texto(p.boton?.enlace, 300);
  return {
    obra: texto(p.obra, 200) || undefined,
    imagen: typeof p.imagen === "string" && (p.imagen.startsWith(PORTADA_PREFIJO) || publicViewPattern.test(p.imagen)) ? p.imagen : undefined,
    alt: texto(p.alt, 300) || undefined,
    credito: texto(p.credito, 200) || undefined,
    titulo: texto(p.titulo, 200) || PORTADA_INICIAL.titulo,
    subtitulo: texto(p.subtitulo, 160) || undefined,
    bajada: texto(p.bajada, 400) || undefined,
    lateral: texto(p.lateral, 80) || undefined,
    boton: texto(p.boton?.texto, 60) && /^(\/|https:\/\/)/.test(enlace) ? { texto: texto(p.boton?.texto, 60), enlace } : undefined,
    tono: p.tono === "oscuro" ? "oscuro" : "claro",
    estilo: p.estilo === "sans" ? "sans" : "serif",
    enfoque: { x: pct(p.enfoque?.x, 50), y: pct(p.enfoque?.y, 40) },
    cifras: p.cifras !== false,
    actualizada: typeof p.actualizada === "string" ? p.actualizada : undefined,
  };
}

export async function getPortada(): Promise<Portada> {
  try {
    return normalizarPortada(await getJson<Partial<Portada>>(PORTADA_KEY));
  } catch {
    return PORTADA_INICIAL;
  }
}

export async function guardarPortada(p: Portada) {
  await putJson(PORTADA_KEY, { ...normalizarPortada(p), actualizada: new Date().toISOString() });
}

/** Vista pública marcada, con una URL nueva para portadas anteriores. */
export const urlMedio = (clave: string) => publicViewPattern.test(clave) ? clave : `/medios/${clave}?vista=2`;

/** Renglones del título; los que van entre *asteriscos* se marcan en cursiva. */
export function renglones(titulo: string) {
  return titulo
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const m = /^\*(.+)\*$/.exec(l);
      return { texto: m ? m[1] : l, cursiva: !!m };
    });
}
