import Link from "next/link";
import type { Metadata } from "next";
import { ViewTransition } from "react";
import { artistHref, artistIndex, getCatalog, lifeSpan } from "@/lib/catalog";
import { Container, PageHeader } from "@/components/PageHeader";

export const revalidate = 60;
export const metadata: Metadata = { title: "Artistas", description: "Índice alfabético de artistas de la pinacoteca costarricense." };

export default async function ArtistasPage() {
  const catalog = await getCatalog();
  const groups = artistIndex(catalog.artists);
  const present = new Set(groups.map((g) => g.letter));
  const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", "Extranjeros"];
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="Índice" title="Artistas" aside={<p className="tnum">{catalog.artists.length} artistas</p>}>
          Pintoras, escultores, grabadores y fotógrafos con obra en la colección, ordenados por apellido. Quienes nacieron fuera del país aparecen también al final, como en PINCEL.
        </PageHeader>
        <nav aria-label="Letras" className="az-bar mt-8 -mx-4 border-y border-rule px-4 py-2 md:-mx-6 md:px-6">
          <ul className="flex flex-wrap gap-x-1 font-sans text-sm">
            {letters.map((l) => (
              <li key={l}>
                <a href={`#${l}`} aria-disabled={!present.has(l)} className="inline-flex h-8 min-w-8 items-center justify-center rounded-full px-1.5 text-ink-2 hover:bg-paper-2 hover:text-ink">
                  {l === "Extranjeros" ? "Extranjeros" : l}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-6">
          {groups.map(({ letter, artists }) => (
            <section key={letter} id={letter} className="scroll-mt-32 border-b border-rule py-6 md:grid md:grid-cols-[8rem_1fr] md:gap-6">
              <h2 className="font-display text-5xl leading-none text-siena" data-reveal>{letter === "Extranjeros" ? <span className="text-3xl">Extranjeros</span> : letter}</h2>
              <ul className="mt-3 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3 md:mt-0">
                {artists.map((a) => (
                  <li key={a.id} data-reveal>
                    <Link href={artistHref(a.id)} className="group flex items-baseline justify-between gap-3 py-1.5">
                      <span className="font-serif text-[1.08rem] text-ink group-hover:text-accent-ink">{a.sortName}</span>
                      <span className="shrink-0 font-sans text-[0.7rem] text-muted tnum">{lifeSpan(a)} · {catalog.worksOf(a.id).length}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Container>
    </ViewTransition>
  );
}
