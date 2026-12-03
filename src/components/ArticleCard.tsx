import Link from "next/link";
import type { Catalog } from "@/lib/catalog";
import { readingMinutes } from "@/lib/markdown";
import type { Article } from "@/lib/types";

/** Ficha de un ensayo de la revista. */
export function ArticleCard({ article, catalog }: { article: Article; catalog: Catalog }) {
  const cover = catalog.work(article.cover ?? article.works[0] ?? "");
  const about = [...article.works.map((w) => catalog.work(w)?.title).filter(Boolean), ...article.artists.map((a) => catalog.artist(a)?.name).filter(Boolean)][0];
  return (
    <article className="group flex flex-col" data-reveal>
      <p className="flex justify-between border-b border-rule pb-2 font-sans text-[0.68rem] text-muted">
        <span className="text-rojo-ink">{article.kicker ?? "Ensayo"}</span>
        <span>{readingMinutes(article.body)} min de lectura</span>
      </p>
      <Link href={`/revista/${article.slug}`} className="mt-4 block">
        {cover?.image && (
          <div className="paspartu cubre aspect-[4/3]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover.image.thumb ?? cover.image.url} alt={cover.image.alt} loading="lazy" decoding="async" />
          </div>
        )}
        {about && <p className="kicker mt-4 text-muted">Sobre {about}</p>}
        <h3 className="mt-1.5 font-display text-[1.6rem] leading-snug text-ink group-hover:text-accent-ink">{article.title}</h3>
        <p className="mt-2 line-clamp-3 font-serif text-[0.98rem] leading-relaxed text-ink-2">{article.summary}</p>
      </Link>
      <p className="mt-3 font-sans text-[0.72rem] text-muted">Por {article.author}</p>
    </article>
  );
}
