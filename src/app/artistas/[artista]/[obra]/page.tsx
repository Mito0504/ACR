import Link from "next/link";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ViewTransition } from "react";
import { ArrowLeft, ArrowRight, ImageOff } from "lucide-react";
import { artistHref, getCatalog, keywordHref, lifeSpan, techniqueHref, themeHref, workHref } from "@/lib/catalog";
import { articlesAbout } from "@/lib/articles";
import { pieceTransition, step } from "@/lib/motion";
import { Container } from "@/components/PageHeader";
import { Visor } from "@/components/Visor";
import { WorkGrid } from "@/components/WorkCard";
import { ArticleCard } from "@/components/ArticleCard";
import { Sources } from "@/components/Sources";
import { Paleta } from "@/components/Paleta";

export const revalidate = 60;

type Props = { params: Promise<{ artista: string; obra: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { obra } = await params;
  const catalog = await getCatalog();
  const w = catalog.work(obra);
  if (!w) return {};
  const author = w.artists.map((a) => catalog.artist(a)?.name).filter(Boolean).join(" y ");
  return {
    title: `${w.title}, ${author}`,
    description: w.description?.slice(0, 160) ?? `${w.title}, de ${author}${w.year ? ` (${w.year})` : ""}.`,
    alternates: { canonical: workHref(w) },
    openGraph: w.image ? { images: [{ url: w.image.url, alt: w.image.alt }] } : undefined,
  };
}

export default async function ObraPage({ params }: Props) {
  const { artista, obra } = await params;
  const catalog = await getCatalog();
  const work = catalog.work(obra);
  if (!work) notFound();
  // Dirección canónica: bajo el primer autor (las direcciones de PINCEL con otro autor redirigen).
  if (!work.artists.includes(artista)) permanentRedirect(workHref(work));

  const authors = work.artists.map((a) => catalog.artist(a)).filter((a) => !!a);
  const technique = work.technique ? catalog.technique(work.technique) : undefined;
  const theme = work.theme ? catalog.theme(work.theme) : undefined;
  const siblings = catalog.worksOf(artista);
  const index = siblings.findIndex((w) => w.id === work.id);
  const prev = index > 0 ? siblings[index - 1] : undefined;
  const next = index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : undefined;
  const more = siblings.filter((w) => w.id !== work.id).slice(0, 5);
  const essays = await articlesAbout({ work: work.id });

  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container className="pt-8 md:pt-12">
        <nav aria-label="Ruta" className="rise font-sans text-[0.78rem] text-muted" style={step(0)}>
          <Link href="/artistas" className="hover:text-ink">Artistas</Link>
          <span className="mx-1.5">/</span>
          <Link href={artistHref(artista)} className="hover:text-ink">{catalog.artist(artista)?.name}</Link>
        </nav>

        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
          {/* Imagen */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <ViewTransition name={pieceTransition(work.id)} share="pieza" default="none">
              {work.image ? (
                <Visor image={work.image} title={work.title}>
                  <div className="hero-frame paspartu settle max-h-[78vh] min-h-[18rem]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={work.image.url} alt={work.image.alt} fetchPriority="high" className="max-h-[72vh]" />
                  </div>
                </Visor>
              ) : (
                <div className="paspartu aspect-[4/3]">
                  <span className="flex flex-col items-center gap-2 font-sans text-sm text-muted"><ImageOff size={26} aria-hidden /> Imagen no disponible</span>
                </div>
              )}
            </ViewTransition>
            {work.image && (
              <p className="mt-3 font-sans text-[0.72rem] leading-relaxed text-muted">
                {work.image.credit}
                {work.image.license && (
                  <>
                    {" · "}
                    {work.image.licenseUrl ? <a href={work.image.licenseUrl} className="underline underline-offset-2" rel="license noopener" target="_blank">{work.image.license}</a> : work.image.license}
                  </>
                )}
                {work.image.source && (
                  <>
                    {" · "}
                    <a href={work.image.source} className="underline underline-offset-2" rel="noopener noreferrer" target="_blank">Origen</a>
                  </>
                )}
              </p>
            )}
          </div>

          {/* Cartela y ficha */}
          <div>
            <p data-reveal="year" className={`font-display leading-none text-siena ${work.yearNum && String(work.yearNum) === work.year ? "text-[4.5rem] md:text-[6rem]" : "text-[2.6rem] md:text-[3.4rem]"}`} aria-hidden>
              {work.year && work.year !== "Sfch" ? work.year : "Sin fecha"}
            </p>
            <h1 className="rise mt-3 font-display text-[2.4rem] italic leading-[1.04] text-ink md:text-[3.2rem]" style={step(1)}>{work.title}</h1>
            <p className="rise mt-2 font-serif text-[1.15rem] text-ink-2" style={step(2)}>
              {authors.map((a, i) => (
                <span key={a.id}>
                  {i > 0 && " y "}
                  <Link href={artistHref(a.id)} className="link">{a.name}</Link>
                  {lifeSpan(a) && <span className="font-sans text-sm text-muted"> ({lifeSpan(a)})</span>}
                </span>
              ))}
            </p>
            <Paleta className="paleta-intro mt-6 w-24" />

            <dl className="ficha mt-6" data-reveal>
              <dt>Autor</dt>
              <dd>
                {authors.map((a, i) => (
                  <span key={a.id}>{i > 0 && " · "}<Link href={artistHref(a.id)}>{a.sortName}</Link></span>
                ))}
              </dd>
              <dt>Título</dt>
              <dd><em>{work.title}</em></dd>
              {technique && (
                <>
                  <dt>Técnica</dt>
                  <dd>
                    {technique.parent && (
                      <><Link href={techniqueHref(technique.parent.path)}>{technique.parent.name}</Link> / </>
                    )}
                    <Link href={techniqueHref(technique.node.path)}>{technique.node.name}</Link>
                    {work.support && <span className="block text-ink-2">{work.support}</span>}
                  </dd>
                </>
              )}
              <dt>Año</dt>
              <dd className="tnum">{work.year ?? "Sin fecha"}</dd>
              {work.dimensions && (<><dt>Medidas</dt><dd className="tnum">{work.dimensions}</dd></>)}
              {theme && (<><dt>Temática</dt><dd><Link href={themeHref(theme.slug)}>{theme.name}</Link></dd></>)}
              {work.collection && (<><dt>Colección</dt><dd>{work.collection}</dd></>)}
              {work.notes && (<><dt>Otros datos</dt><dd>{work.notes}</dd></>)}
              {work.keywords?.length ? (
                <>
                  <dt>Palabras clave</dt>
                  <dd className="flex flex-wrap gap-1.5 pt-1">
                    {work.keywords.map((k) => (
                      <Link key={k} href={keywordHref(k)} className="chip !text-[0.74rem]">{k}</Link>
                    ))}
                  </dd>
                </>
              ) : null}
            </dl>

            {work.description && <p className="mt-8 font-serif text-[1.12rem] leading-relaxed text-ink" data-reveal>{work.description}</p>}

            {work.sources?.length ? <Sources sources={work.sources} className="mt-10" /> : null}

            {(prev || next) && (
              <nav aria-label="Otras obras del artista" className="mt-10 grid grid-cols-2 gap-3 border-t border-rule pt-4 font-sans text-sm">
                {prev ? (
                  <Link href={workHref(prev)} className="group flex flex-col gap-1">
                    <span className="inline-flex items-center gap-1 text-xs text-muted"><ArrowLeft size={13} aria-hidden /> Anterior</span>
                    <span className="font-display text-lg italic leading-tight text-ink group-hover:text-accent-ink">{prev.title}</span>
                  </Link>
                ) : <span />}
                {next && (
                  <Link href={workHref(next)} className="group flex flex-col items-end gap-1 text-right">
                    <span className="inline-flex items-center gap-1 text-xs text-muted">Siguiente <ArrowRight size={13} aria-hidden /></span>
                    <span className="font-display text-lg italic leading-tight text-ink group-hover:text-accent-ink">{next.title}</span>
                  </Link>
                )}
              </nav>
            )}
          </div>
        </div>

        {essays.length > 0 && (
          <section className="mt-20">
            <h2 className="section-head" data-reveal>Ensayos sobre esta obra</h2>
            <div className="mt-6 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {essays.map((a) => <ArticleCard key={a.slug} article={a} catalog={catalog} />)}
            </div>
          </section>
        )}

        {more.length > 0 && (
          <section className="mt-20">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="section-head" data-reveal>Más de {catalog.artist(artista)?.name}</h2>
              <Link href={artistHref(artista)} className="font-sans text-xs uppercase tracking-[0.06em] text-ink hover:text-accent-ink">Todas sus obras</Link>
            </div>
            <div className="mt-8"><WorkGrid works={more} catalog={catalog} showAuthor={false} /></div>
          </section>
        )}
      </Container>
    </ViewTransition>
  );
}
