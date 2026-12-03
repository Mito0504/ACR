import Link from "next/link";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ViewTransition } from "react";
import { artistHref, byYear, getCatalog, lifeSpan } from "@/lib/catalog";
import { legacyArtistLetter } from "@/lib/pincel";
import { articlesAbout } from "@/lib/articles";
import { Container, PageHeader } from "@/components/PageHeader";
import { WorkGrid } from "@/components/WorkCard";
import { Pagination, Showing, pageOf, paginate } from "@/components/Pagination";
import { ArticleCard } from "@/components/ArticleCard";
import { Sources } from "@/components/Sources";
import { ArtistDirectory } from "@/components/ArtistDirectory";
import { EditarEnSitio } from "@/components/EditarEnSitio";
import { StructuredData } from "@/components/StructuredData";
import { SITE } from "@/lib/site";

export const revalidate = 60;

type Props = { params: Promise<{ artista: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { artista } = await params;
  const a = (await getCatalog()).artist(artista);
  if (a) {
    const description = a.bio?.slice(0, 160) ?? `Obras de ${a.name} en la pinacoteca costarricense.`;
    const url = artistHref(a.id);
    return { title: a.name, description, alternates: { canonical: url },
      openGraph: { type: "website", siteName: SITE.name, locale: "es_CR", url, title: a.name, description,
        images: a.image ? [{ url: a.image.url, alt: a.image.alt }] : undefined } };
  }
  const letter = legacyArtistLetter(artista);
  return letter ? { title: `Artistas · ${letter}` } : {};
}

export default async function ArtistaPage({ params, searchParams }: Props) {
  const [{ artista }, sp] = await Promise.all([params, searchParams]);
  const catalog = await getCatalog();
  const artist = catalog.artist(artista);
  if (!artist) {
    const letter = legacyArtistLetter(artista);
    if (letter) return <ArtistDirectory catalog={catalog} letter={letter} />;
    notFound();
  }
  if (artist.id !== artista) {
    const query = new URLSearchParams();
    for (const [name, value] of Object.entries(sp)) {
      for (const item of Array.isArray(value) ? value : [value]) if (item !== undefined) query.append(name, item);
    }
    permanentRedirect(`${artistHref(artist.id)}${query.size ? `?${query}` : ""}`);
  }
  const orden = sp.orden === "titulo" ? "titulo" : "anio";
  const works = [...catalog.worksOf(artist.id)].sort(orden === "titulo" ? (a, b) => a.title.localeCompare(b.title, "es") : byYear);
  const { pages, current, slice, from, to } = paginate(works, pageOf(sp));
  const essays = await articlesAbout({ artist: artist.id });

  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <StructuredData value={{ "@type": artist.born || artist.died ? "Person" : "Thing", name: artist.name, url: new URL(artistHref(artist.id), SITE.url).href,
          description: artist.bio, birthDate: artist.born ? String(artist.born) : undefined, deathDate: artist.died ? String(artist.died) : undefined,
          image: artist.image ? new URL(artist.image.thumb ?? artist.image.url, SITE.url).href : undefined }} />
        <PageHeader
          kicker={[artist.discipline, artist.foreign ? "Extranjero" : null].filter(Boolean).join(" · ") || "Artista"}
          title={artist.name}
          aside={<div>
            {artist.image && <figure className="mb-3 max-w-36">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={artist.image.thumb ?? artist.image.url} alt={artist.image.alt} className="h-auto max-w-full rounded-[2px]" />
              {artist.image.credit && <figcaption className="mt-1 text-[0.7rem]">{artist.image.source ? <a href={artist.image.source} className="underline">{artist.image.credit}</a> : artist.image.credit}{artist.image.license && ` · ${artist.image.license}`}</figcaption>}
            </figure>}
            <p className="tnum">{lifeSpan(artist)}<br />{works.length} {works.length === 1 ? "obra" : "obras"}</p>
          </div>}
        >
          {artist.bio}
        </PageHeader>
        <EditarEnSitio to={`/fichas/artista/${artist.id}`} />

        {essays.length > 0 && (
          <section className="mt-12">
            <h2 className="section-head" data-reveal>En la revista</h2>
            <div className="mt-6 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {essays.map((a) => <ArticleCard key={a.slug} article={a} catalog={catalog} />)}
            </div>
          </section>
        )}

        <section className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-3 border-t border-rule-strong pt-3">
            <h2 className="font-display text-[2rem] leading-tight">Obras</h2>
            <div className="flex items-center gap-2 font-sans text-xs">
              <span className="text-muted">Ordenar por</span>
              <Link href={`/artistas/${artist.id}`} className="chip" data-active={orden === "anio"}>Año</Link>
              <Link href={`/artistas/${artist.id}?orden=titulo`} className="chip" data-active={orden === "titulo"}>Título</Link>
            </div>
          </div>
          <div className="mb-6 mt-2"><Showing total={works.length} from={from} to={to} /></div>
          <WorkGrid works={slice} catalog={catalog} showAuthor={false} priorityCount={5} />
          <Pagination pages={pages} current={current} base={`/artistas/${artist.id}`} params={sp} />
        </section>

        {artist.sources?.length ? <Sources sources={artist.sources} className="mt-16" /> : null}
      </Container>
    </ViewTransition>
  );
}
