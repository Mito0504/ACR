import Link from "next/link";
import { ViewTransition } from "react";
import { ImageOff } from "lucide-react";
import type { Catalog } from "@/lib/catalog";
import { workHref } from "@/lib/catalog";
import { pieceTransition } from "@/lib/motion";
import type { Work } from "@/lib/types";

export function authorNames(catalog: Catalog, work: Work) {
  return work.artists.map((a) => catalog.artist(a)?.name ?? a).join(" y ");
}

/**
 * Ficha de una obra: la miniatura en su proporción real (que se convierte en
 * la imagen principal al abrir la obra) y la cartela.
 */
export function WorkCard({ work, catalog, showAuthor = true, priority = false }: { work: Work; catalog: Catalog; showAuthor?: boolean; priority?: boolean }) {
  const img = work.image;
  // Proporción real de la imagen (4:5 si no se conoce): la tarjeta nunca deja huecos ni recorta.
  const r = img?.width && img?.height ? img.width / img.height : 0.8;
  return (
    <article className="work-card group" data-reveal style={{ "--r": r.toFixed(4) } as React.CSSProperties}>
      <Link href={workHref(work)} className="block">
        <ViewTransition name={pieceTransition(work.id)} share="pieza" default="none">
          <div className="paspartu obra-marco" data-fx="entrada">
            {img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={img.thumb ?? img.url}
                alt={img.alt}
                loading={priority ? "eager" : "lazy"}
                decoding="async"
                fetchPriority={priority ? "high" : undefined}
              />
            ) : (
              <span className="flex flex-col items-center gap-2 font-sans text-xs text-muted">
                <ImageOff size={22} aria-hidden /> Imagen no disponible
              </span>
            )}
          </div>
        </ViewTransition>
        <h3 className="mt-3 font-display text-[1.16rem] font-semibold italic leading-snug text-ink group-hover:text-rojo-ink">{work.title}</h3>
        <p className="cartela mt-1 flex flex-wrap gap-x-2">
          {showAuthor && <span className="text-ink-2">{authorNames(catalog, work)}</span>}
          <span className="tnum text-rojo-ink">{work.year ?? "Sin fecha"}</span>
        </p>
      </Link>
    </article>
  );
}

export function WorkGrid({ works, catalog, showAuthor = true, priorityCount = 0 }: { works: Work[]; catalog: Catalog; showAuthor?: boolean; priorityCount?: number }) {
  if (!works.length) {
    return <p className="py-12 text-center font-display text-2xl text-muted">No hay obras que coincidan.</p>;
  }
  return (
    <div className="work-grid">
      {works.map((w, i) => (
        <WorkCard key={w.id} work={w} catalog={catalog} showAuthor={showAuthor} priority={i < priorityCount} />
      ))}
    </div>
  );
}
