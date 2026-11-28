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
 * Ficha de una obra en una cuadrícula: paspartú con la miniatura (que se
 * convierte en la imagen principal al abrir la obra) y cartela.
 */
export function WorkCard({ work, catalog, showAuthor = true, priority = false }: { work: Work; catalog: Catalog; showAuthor?: boolean; priority?: boolean }) {
  const img = work.image;
  return (
    <article className="work-card group" data-reveal>
      <Link href={workHref(work)} className="block">
        <ViewTransition name={pieceTransition(work.id)} share="pieza" default="none">
          <div className="paspartu aspect-[4/5]">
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
        <div className="mt-3 flex items-baseline justify-between gap-3 border-b border-rule pb-2">
          <h3 className="min-w-0 font-display text-[1.3rem] italic leading-snug text-ink group-hover:text-accent-ink">{work.title}</h3>
          <span className="shrink-0 font-sans text-[0.72rem] text-siena-ink tnum">{work.year ?? "Sfch"}</span>
        </div>
        {showAuthor && <p className="cartela mt-1.5">{authorNames(catalog, work)}</p>}
      </Link>
    </article>
  );
}

export function WorkGrid({ works, catalog, showAuthor = true, priorityCount = 0 }: { works: Work[]; catalog: Catalog; showAuthor?: boolean; priorityCount?: number }) {
  if (!works.length) {
    return <p className="py-12 text-center font-display text-2xl text-muted">No hay obras que coincidan.</p>;
  }
  return (
    <div className="work-grid grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {works.map((w, i) => (
        <WorkCard key={w.id} work={w} catalog={catalog} showAuthor={showAuthor} priority={i < priorityCount} />
      ))}
    </div>
  );
}
