import Link from "next/link";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ViewTransition } from "react";
import { ArrowLeft, ArrowRight, ImageOff } from "lucide-react";
import { artistHref, getCatalog, keywordHref, lifeSpan, techniqueHref, themeHref, workHref } from "@/lib/catalog";
import { articlesAbout } from "@/lib/articles";
import { pincelWork } from "@/lib/pincel";
import { pieceTransition, step } from "@/lib/motion";
import { Container } from "@/components/PageHeader";
import { Visor } from "@/components/Visor";
import { WorkGrid } from "@/components/WorkCard";
import { ArticleCard } from "@/components/ArticleCard";
import { Sources } from "@/components/Sources";
import { SalaColor } from "@/components/SalaColor";
import { Compartir, RegresarFicha } from "@/components/Compartir";
import { EditarEnSitio } from "@/components/EditarEnSitio";
import { StructuredData } from "@/components/StructuredData";
import { SITE } from "@/lib/site";
import { ImagenTeselada } from "@/components/Teselas";

export const revalidate = 60;

type Props = { params: Promise<{ artista: string; obra: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { obra } = await params;
  const catalog = await getCatalog();
  const w = catalog.work(obra);
  if (!w) return {};
  const author = w.artists.map((a) => catalog.artist(a)?.name).filter(Boolean).join(" y ");
  const title = author ? `${w.title}, ${author}` : w.title;
  const description = w.description?.slice(0, 160) ?? `${title}${w.year ? ` (${w.year})` : ""}. Ficha de la pinacoteca digital del arte costarricense.`;
  const url = workHref(w);
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: "website", siteName: SITE.name, locale: "es_CR", url, title, description,
      images: w.image ? [{ url: w.image.url, alt: w.image.alt }] : undefined },
  };
}

export default async function ObraPage({ params }: Props) {
  const { artista, obra } = await params;
  const catalog = await getCatalog();
  const work = catalog.work(obra) ?? catalog.work(pincelWork(`/artistas/${artista}/${obra}`) ?? "");
  if (!work) notFound();
  // Dirección canónica: bajo el primer autor (las direcciones de PINCEL con otro autor redirigen).
  if (work.id !== obra || !work.artists.includes(artista)) permanentRedirect(workHref(work));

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
      <div>
        <StructuredData value={{ "@type": "VisualArtwork", name: work.title, url: new URL(workHref(work), SITE.url).href,
          inLanguage: "es-CR", creator: authors.map((artist) => ({ "@type": "Person", name: artist.name, url: new URL(artistHref(artist.id), SITE.url).href })),
          description: work.description, dateCreated: work.yearNum ? String(work.yearNum) : undefined,
          copyrightNotice: work.publicDomain ? "Obra en dominio público" : undefined,
          artMedium: [technique?.node.name, work.support].filter(Boolean).join(" · ") || undefined, keywords: work.keywords,
          citation: work.sources?.map((source) => ({ "@type": "CreativeWork", name: source.label, url: source.url })),
          image: work.image ? { "@type": "ImageObject", contentUrl: new URL(work.image.thumb ?? work.image.url, SITE.url).href,
            caption: work.image.alt, creditText: work.image.credit, license: work.image.licenseUrl, acquireLicensePage: work.image.source } : undefined }} />
        {/* Sala: la obra sola, grande, sobre un muro que toma su matiz. */}
        <SalaColor src={work.image?.thumb ?? work.image?.url}>
          <div className="mx-auto max-w-[1280px] px-4 pt-5 md:px-6">
            <nav aria-label="Ruta" className="rise font-sans text-[0.9rem] text-white/70" style={step(0)}>
              <Link href="/artistas" className="hover:text-white">Artistas</Link>
              <span className="mx-1.5">/</span>
              <Link href={artistHref(artista)} className="hover:text-white">{catalog.artist(artista)?.name}</Link>
            </nav>
          </div>
          <div className="hero-frame muro">
            <ViewTransition name={pieceTransition(work.id)} share="pieza" default="none">
              {work.image ? (
                <Visor image={{ url: work.image.url, alt: work.image.alt, credit: work.image.credit }} title={work.title}>
                  <span className="settle block">
                    <ImagenTeselada src={work.image.url} alt={work.image.alt} />
                  </span>
                </Visor>
              ) : (
                <span className="flex flex-col items-center gap-2 font-sans text-white/70"><ImageOff size={28} aria-hidden /> Imagen no disponible</span>
              )}
            </ViewTransition>
          </div>
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-end justify-between gap-x-10 gap-y-4 px-4 pb-10 md:px-6">
            <div className="min-w-0">
              <h1 className="rise font-display text-[2.3rem] font-medium italic leading-[1.04] md:text-[3.3rem]" style={step(1)}>{work.title}</h1>
              <p className="rise mt-2 font-sans text-[1.1rem] text-white/85" style={step(2)}>
                {authors.map((a, i) => (
                  <span key={a.id}>{i > 0 && " y "}<Link href={artistHref(a.id)} className="underline-offset-4 hover:underline">{a.name}</Link></span>
                ))}
                {work.year && work.year !== "Sfch" ? `, ${work.year}` : ""}
              </p>
            </div>
            {work.image && (
              <p className="rise max-w-md font-sans text-[0.8rem] leading-relaxed text-white/60" style={step(3)}>
                {work.image.credit}
                {work.image.license && (<>{" · "}{work.image.licenseUrl ? <a href={work.image.licenseUrl} className="underline underline-offset-2" rel="license noopener" target="_blank">{work.image.license}</a> : work.image.license}</>)}
                {work.image.source && (<>{" · "}<a href={work.image.source} className="underline underline-offset-2" rel="noopener noreferrer" target="_blank">Origen</a></>)}
              </p>
            )}
          </div>
        </SalaColor>

      <Container className="pt-12">
        <div className="mb-6 flex flex-wrap items-center gap-x-5 font-sans text-sm"><RegresarFicha /><Compartir title={work.title} /><EditarEnSitio to={`/fichas/obra/${work.id}`} /></div>
        <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
          <div>
            <h2 className="section-head" data-reveal>Ficha</h2>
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
              {work.publicDomain && (<><dt>Derechos de la obra</dt><dd>Dominio público</dd></>)}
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

          </div>
          <div>
            {work.description && <p className="font-serif text-[1.18rem] leading-relaxed text-ink" data-reveal>{work.description}</p>}
            {lifeSpan(authors[0] ?? { id: "", name: "", sortName: "" }) && <p className="mt-4 font-sans text-[0.95rem] text-muted" data-reveal>{authors.map((a) => `${a.name} (${lifeSpan(a)})`).join(" · ")}</p>}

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
              <Link href={artistHref(artista)} className="font-sans text-[0.95rem] text-ink underline-offset-4 hover:text-rojo-ink hover:underline">Todas sus obras</Link>
            </div>
            <div className="mt-8"><WorkGrid works={more} catalog={catalog} showAuthor={false} /></div>
          </section>
        )}
      </Container>
      </div>
    </ViewTransition>
  );
}
