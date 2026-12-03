import Link from "next/link";
import { UserRound } from "lucide-react";
import { ViewTransition } from "react";
import { artistHref, artistIndex, lifeSpan, type Catalog } from "@/lib/catalog";
import { fold, plural } from "@/lib/text";
import { Container, PageHeader } from "./PageHeader";

const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", "Extranjeros"];

export function ArtistDirectory({ catalog, letter }: { catalog: Catalog; letter?: string }) {
  const all = artistIndex(catalog.artists);
  const groups = letter ? [{ letter, artists: catalog.artists.filter((artist) => fold(artist.sortName).charAt(0).toUpperCase() === letter) }] : all;
  const present = new Set(all.map((group) => group.letter));
  const total = letter ? groups[0].artists.length : catalog.artists.length;

  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="Índice" title={letter ? `Artistas · ${letter}` : "Artistas"} aside={<p className="tnum">{plural(total, "artista", "artistas")}</p>}>
          Artistas de la colección, ordenados por apellido.
        </PageHeader>
        <nav aria-label="Letras" className="az-bar mt-8 -mx-4 border-y border-rule px-4 py-2 md:-mx-6 md:px-6">
          <ul className="flex flex-wrap gap-x-1 font-sans text-sm">
            {letter && <li><Link href="/artistas" className="chip">Todo A–Z</Link></li>}
            {letters.map((l) => {
              const anchor = `#${l}`;
              const href = l === "Extranjeros" ? `/artistas${anchor}` : `/artistas/${l.toLowerCase()}`;
              return <li key={l}>
                <a href={letter ? href : anchor} aria-current={l === letter ? "page" : undefined} aria-disabled={!letter && !present.has(l)}
                  className="inline-flex h-8 min-w-8 items-center justify-center rounded-[2px] px-1.5 text-ink-2 hover:bg-paper-2 hover:text-ink">{l}</a>
              </li>;
            })}
          </ul>
        </nav>
        {groups.map((group) => (
          <section key={group.letter} id={group.letter} className="scroll-mt-32 border-b border-rule py-7">
            <h2 className="mb-5 font-display text-4xl text-rojo" data-reveal>{group.letter}</h2>
            {group.artists.length ? (
              <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4" aria-label={`Artistas · ${group.letter}`}>
                {group.artists.map((artist) => (
                  <li key={artist.id} className="min-w-0" data-reveal>
                    <Link href={artistHref(artist.id)} className="group block" prefetch={false}>
                      <div className="paspartu obra-marco">
                        {artist.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={artist.image.thumb ?? artist.image.url} alt={artist.image.alt} loading="lazy" decoding="async" />
                        ) : <span className="flex flex-col items-center gap-2 px-2 text-center font-sans text-xs text-muted"><UserRound size={25} aria-hidden />Retrato no disponible</span>}
                      </div>
                      <h3 className="mt-2 font-display text-lg text-ink [overflow-wrap:anywhere] group-hover:text-accent-ink">{artist.sortName}</h3>
                      <p className="cartela mt-1">{[lifeSpan(artist), plural(catalog.worksOf(artist.id).length, "obra", "obras")].filter(Boolean).join(" · ")}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="font-serif text-ink-2">Todavía no hay artistas catalogados para esta letra.</p>}
          </section>
        ))}
      </Container>
    </ViewTransition>
  );
}
