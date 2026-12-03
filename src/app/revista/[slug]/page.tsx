import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { BookMarked, Clock } from "lucide-react";
import { artistHref, getCatalog, lifeSpan, techniqueLabel, workHref } from "@/lib/catalog";
import { getArticle } from "@/lib/articles";
import { isAdmin } from "@/lib/auth";
import { readingMinutes, renderArticle } from "@/lib/markdown";
import { pieceTransition, step } from "@/lib/motion";
import { SITE } from "@/lib/site";
import { formatDate } from "@/lib/text";
import { ReadingProgress } from "@/components/ReadingProgress";
import { Toc } from "@/components/Toc";
import { Sources } from "@/components/Sources";
import { Visor } from "@/components/Visor";
import { EditarEnSitio } from "@/components/EditarEnSitio";
import { StructuredData } from "@/components/StructuredData";
import { ImagenTeselada } from "@/components/Teselas";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ vista?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await getArticle((await params).slug);
  if (!a || a.status !== "publicado") return { robots: { index: false, follow: false } };
  const catalog = await getCatalog();
  const cover = catalog.work(a.cover ?? a.works[0] ?? "");
  const url = `/revista/${a.slug}`;
  return {
    title: a.title,
    description: a.summary,
    alternates: { canonical: url },
    openGraph: { type: "article", siteName: SITE.name, locale: "es_CR", url, title: a.title, description: a.summary,
      authors: [a.author], publishedTime: a.published ?? a.created, modifiedTime: a.updated,
      images: cover?.image ? [{ url: cover.image.url, alt: cover.image.alt }] : undefined },
  };
}

export default async function Ensayo({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const article = await getArticle(slug);
  // Los borradores solo los ve el administrador (vista previa desde el panel).
  const preview = sp.vista === "previa" && (await isAdmin());
  if (!article || (article.status !== "publicado" && !preview)) notFound();
  const catalog = await getCatalog();
  const { html, toc } = renderArticle(article.body, catalog);
  const cover = catalog.work(article.cover ?? article.works[0] ?? "");
  const works = article.works.map((w) => catalog.work(w)).filter((w) => !!w);
  const artists = [...new Set([...article.artists, ...works.flatMap((w) => w.artists)])].map((a) => catalog.artist(a)).filter((a) => !!a);
  const date = article.published ?? article.updated;

  return (
    <>
      <ReadingProgress target="article-body" />
      <ViewTransition enter="pagina" exit="pagina" default="none">
        <article id="top" className="mx-auto max-w-[1280px] px-4 pt-10 md:px-6 md:pt-14">
          {article.status === "publicado" && <StructuredData value={{ "@type": "Article", headline: article.title,
            description: article.summary, author: { "@type": "Person", name: article.author }, inLanguage: "es-CR",
            datePublished: date, dateModified: article.updated, url: new URL(`/revista/${article.slug}`, SITE.url).href,
            citation: article.references.map((source) => source.url),
            image: cover?.image ? new URL(cover.image.url, SITE.url).href : undefined }} />}
          {preview && article.status !== "publicado" && (
            <p className="mb-6 rounded-[2px] border border-rojo bg-paper-2 px-4 py-2 text-center font-sans text-sm text-rojo-ink">Vista previa de un borrador: no es visible para el público.</p>
          )}
          <header className="relative mx-auto max-w-3xl text-center">
            <p className="rise kicker text-rojo-ink" style={step(0)}>{article.kicker ?? "Ensayo"}</p>
            <h1 className="rise mt-3 font-display text-[2.3rem] leading-[1.06] text-ink md:text-[3.6rem]" style={step(1)}>{article.title}</h1>
            <p className="rise mx-auto mt-5 max-w-2xl font-display text-[1.4rem] italic leading-snug text-ink-2 md:text-[1.7rem]" style={step(2)}>{article.summary}</p>
            <div className="rise mt-7 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-y border-rule py-3 font-sans text-[0.74rem] text-muted" style={step(3)}>
              <span className="font-semibold text-ink-2">{article.author}</span>
              <time dateTime={date}>{formatDate(date)}</time>
              <span className="inline-flex items-center gap-1"><Clock size={12} aria-hidden /> {readingMinutes(article.body)} min de lectura</span>
              {article.references.length > 0 && <span className="inline-flex items-center gap-1"><BookMarked size={12} aria-hidden /> {article.references.length} fuentes</span>}
            </div>
            <EditarEnSitio to={`/editar/${article.slug}`} label="Editar ensayo" />
          </header>

          {cover?.image && (
            <figure className="hero-frame mx-auto mt-10 max-w-5xl">
              <ViewTransition name={pieceTransition(cover.id)} share="pieza" default="none">
                <Visor image={{ url: cover.image.url, alt: cover.image.alt, credit: cover.image.credit }} title={cover.title}>
                  <div className="paspartu settle">
                    <ImagenTeselada src={cover.image.url} alt={cover.image.alt} className="max-h-[70vh]" />
                  </div>
                </Visor>
              </ViewTransition>
              <figcaption className="mt-2 flex flex-wrap justify-between gap-2 font-sans text-xs text-ink-2">
                <Link href={workHref(cover)} className="hover:text-accent-ink"><em>{cover.title}</em>, {cover.artists.map((a) => catalog.artist(a)?.name).join(" y ")}{cover.year ? `, ${cover.year}` : ""}</Link>
                <span className="text-muted">{cover.image.credit}</span>
              </figcaption>
            </figure>
          )}

          {/* Cuerpo: índice · texto · ficha */}
          <div className="mt-12 grid gap-10 xl:grid-cols-[13rem_minmax(0,40rem)_18rem] xl:justify-center xl:gap-12">
            <div className="hidden xl:block" data-reveal>
              <Toc entries={toc} variant="sidebar" />
            </div>
            <div id="article-body" className="min-w-0">
              <Toc entries={toc} variant="inline" />
              <div className="wiki-content" dangerouslySetInnerHTML={{ __html: html }} />
              <span className="barra-roja mx-auto mt-14" data-reveal="draw" aria-hidden />
              {article.references.length > 0 && <Sources sources={article.references} title="Referencias" className="mt-10" />}
              <p className="mt-10 border-t border-rule pt-4 font-sans text-xs text-muted">
                Cómo citar: {article.author}, «{article.title}», {SITE.name}, {formatDate(date)}. {SITE.url}/revista/{article.slug}
              </p>
            </div>
            <aside className="min-w-0 xl:sticky xl:top-24 xl:self-start" aria-label="Fichas relacionadas">
              {works.map((w) => (
                <section key={w.id} className="mb-6 border-t-2 border-rojo bg-card p-4 shadow-card" data-reveal>
                  <p className="kicker text-rojo-ink">Ficha de la obra</p>
                  <Link href={workHref(w)} className="mt-2 block font-display text-[1.35rem] italic leading-tight text-ink hover:text-accent-ink">{w.title}</Link>
                  <dl className="cartela mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                    <dt>Autor</dt><dd><strong>{w.artists.map((a) => catalog.artist(a)?.name).join(" y ")}</strong></dd>
                    {w.year && (<><dt>Año</dt><dd>{w.year}</dd></>)}
                    {w.technique && (<><dt>Técnica</dt><dd>{techniqueLabel(catalog, w.technique)}{w.support ? `, ${w.support}` : ""}</dd></>)}
                    {w.dimensions && (<><dt>Medidas</dt><dd>{w.dimensions}</dd></>)}
                    {w.collection && (<><dt>Colección</dt><dd>{w.collection}</dd></>)}
                  </dl>
                </section>
              ))}
              {artists.map((a) => (
                <section key={a.id} className="mb-6 border-t border-rule pt-3" data-reveal>
                  <p className="kicker text-muted">Artista</p>
                  <Link href={artistHref(a.id)} className="mt-1 block font-display text-[1.3rem] leading-tight text-ink hover:text-accent-ink">{a.name}</Link>
                  <p className="cartela">{[lifeSpan(a), a.discipline].filter(Boolean).join(" · ")}</p>
                  <p className="mt-2 line-clamp-4 font-serif text-[0.92rem] leading-snug text-ink-2">{a.bio}</p>
                </section>
              ))}
            </aside>
          </div>
        </article>
      </ViewTransition>
    </>
  );
}
