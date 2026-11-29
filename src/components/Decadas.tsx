import Link from "next/link";
import type { Work } from "@/lib/types";
import { Desliz } from "./Desliz";

/**
 * Línea de tiempo por décadas: un eje fino con un punto por década y, debajo,
 * una tarjeta con una obra de esa década (en el mismo marco cuadrado que el
 * resto de las obras, centrada y sin recortar), el año en grande, cuántas obras
 * hay y una barra de densidad. Se desliza en horizontal con imán y flechas.
 */
export function Decadas({ decades, active, works = [] }: { decades: { decade: number; count: number }[]; active?: number; works?: Work[] }) {
  if (!decades.length) return null;
  const max = Math.max(...decades.map((d) => d.count));
  const muestra = (decade: number) =>
    works
      .filter((w) => w.image && w.yearNum && w.yearNum >= decade && w.yearNum < decade + 10)
      .sort((a, b) => (b.image?.width ?? 0) - (a.image?.width ?? 0))[0];
  return (
    <nav aria-label="Décadas" data-reveal>
      <Desliz etiqueta="Décadas de la colección" className="linea">
        {decades.map((d) => {
          const obra = muestra(d.decade);
          const img = obra?.image;
          return (
            <Link
              key={d.decade}
              href={`/obras-por-anio?desde=${d.decade}&hasta=${d.decade + 9}&orden=anio-asc`}
              aria-current={active === d.decade ? "true" : undefined}
              className="linea-item group"
            >
              <span className="linea-punto" aria-hidden />
              <span className="linea-marco">
                {img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={img.thumb ?? img.url} alt="" loading="lazy" decoding="async" />
                ) : (
                  <span className="linea-vacio" aria-hidden>{d.decade}</span>
                )}
              </span>
              <span className="linea-anio tnum">
                {d.decade}
                <small>s</small>
              </span>
              <span className="linea-cuenta tnum">
                {d.count} {d.count === 1 ? "obra" : "obras"}
              </span>
              <span className="linea-densidad" aria-hidden>
                <span style={{ width: `${Math.max(6, (d.count / max) * 100)}%` }} />
              </span>
            </Link>
          );
        })}
      </Desliz>
    </nav>
  );
}
