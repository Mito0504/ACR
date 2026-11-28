import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { byYear, getCatalog, lifeSpan } from "@/lib/catalog";
import { articlesAbout } from "@/lib/articles";
import { Container, PageHeader } from "@/components/PageHeader";
import { WorkGrid } from "@/components/WorkCard";
import { Pagination, Showing, pageOf, paginate } from "@/components/Pagination";
import { ArticleCard } from "@/components/ArticleCard";
import { Sources } from "@/components/Sources";

export const revalidate = 60;

type Props = { params: Promise<{ artista: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { artista } = await params;
  const a = (await getCatalog()).artist(artista);
  return a ? { title: a.name, description: a.bio?.slice(0, 160) ?? `Obras de ${a.name} en la pinacoteca costarricense.` } : {};
}

export default async function ArtistaPage({ params, searchParams }: Props) {
  const [{ artista }, sp] = await Promise.all([params, searchParams]);
  const catalog = await getCatalog();
  const artist = catalog.artist(artista);
  if (!artist) notFound();
  const orden = sp.orden === "titulo" ? "titulo" : "anio";
  const works = [...catalog.worksOf(artist.id)].sort(orden === "titulo" ? (a, b) => a.title.localeCompare(b.title, "es") : byYear);
  const { pages, current, slice, from, to } = paginate(works, pageOf(sp));
  const essays = await articlesAbout({ artist: artist.id });

  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader
          kicker={[artist.discipline, artist.foreign ? "Extranjero" : null].filter(Boolean).join(" · ") || "Artista"}
          title={artist.name}
          aside={<p className="tnum">{lifeSpan(artist)}<br />{works.length} {works.length === 1 ? "obra" : "obras"}</p>}
        >
          {artist.bio}
        </PageHeader>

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
