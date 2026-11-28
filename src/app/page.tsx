import Link from "next/link";
import { ViewTransition } from "react";
import { ArrowUpRight, Shuffle } from "lucide-react";
import { getCatalog, artistHref, lifeSpan, techniqueHref, themeHref, workHref } from "@/lib/catalog";
import { publishedArticles } from "@/lib/articles";
import { pieceTransition, step } from "@/lib/motion";
import { Container } from "@/components/PageHeader";
import { Decadas } from "@/components/Decadas";
import { WorkCard, authorNames } from "@/components/WorkCard";
import { ArticleCard } from "@/components/ArticleCard";

export const revalidate = 60;

export default async function HomePage() {
  const [catalog, articles] = await Promise.all([getCatalog(), publishedArticles()]);
  const lead = articles[0];
  const leadWork = lead ? catalog.work(lead.cover ?? lead.works[0] ?? "") : undefined;
  const featured = leadWork ?? catalog.works.filter((w) => w.image && w.yearNum).sort((a, b) => (a.yearNum ?? 0) - (b.yearNum ?? 0))[0];
  const withImages = catalog.works.filter((w) => w.image && w.id !== featured?.id);
  const selection = withImages.slice(0, 14);
  const artists = [...catalog.artists].sort((a, b) => catalog.worksOf(b.id).length - catalog.worksOf(a.id).length).slice(0, 12);


  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <div>
        {/* Sello: el bloque bermellón de la identidad, con la obra destacada a la derecha. */}
        <section className="sello" data-fx="sello">
          <div className="mx-auto grid max-w-[1280px] gap-10 px-4 pb-14 pt-12 md:px-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:items-end lg:gap-14 lg:pt-16">
            <div className="sello-texto">
              <h1 className="font-display text-[2.9rem] leading-[0.98] text-white md:text-[4.8rem] [overflow-wrap:anywhere]">
                <span className="emerge"><span>La pinacoteca</span></span>
                <span className="emerge" style={step(1)}><span>de Costa Rica,</span></span>
                <span className="emerge" style={step(2)}><span className="italic">abierta a todos</span></span>
              </h1>
              <div className="rise mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 font-sans text-[1.02rem] text-white" style={step(4)}>
                <p className="tnum">
                  {catalog.works.length.toLocaleString("es-CR")} obras · {catalog.artists.length.toLocaleString("es-CR")} artistas · {articles.length} ensayos
                </p>
                <Link href="/obras-por-titulo" className="sello-btn">Ver la colección</Link>
                <Link href="/azar" prefetch={false} className="inline-flex items-center gap-1.5 text-white underline-offset-4 hover:underline">
                  <Shuffle size={15} aria-hidden /> Una obra al azar
                </Link>
              </div>
            </div>
            {featured && (
              <Link href={lead ? `/revista/${lead.slug}` : workHref(featured)} className="sello-obra-wrap group block">
                <ViewTransition name={pieceTransition(featured.id)} share="pieza" default="none">
                  <div className="settle sello-obra">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={featured.image!.url} alt={featured.image!.alt} fetchPriority="high" />
                  </div>
                </ViewTransition>
                <div className="rise mt-4 flex items-baseline justify-between gap-4 text-white" style={step(5)}>
                  <p className="min-w-0">
                    <span className="font-display text-[1.35rem] italic leading-tight">{featured.title}</span>
                    <span className="block font-sans text-[0.92rem] text-white">{authorNames(catalog, featured)}{featured.year ? `, ${featured.year}` : ""}</span>
                  </p>
                  <span className="shrink-0 font-sans text-[0.92rem] text-white group-hover:underline">{lead ? "Leer el ensayo" : "Ver la ficha"} <ArrowUpRight size={14} className="inline" aria-hidden /></span>
                </div>
              </Link>
            )}
          </div>
        </section>

      <Container>
        {/* La colección en cifras: números que suben al aparecer. */}
        <section className="grid grid-cols-2 gap-x-8 gap-y-10 border-b border-rule py-14 md:grid-cols-4" aria-label="La colección en cifras">
          {[
            [catalog.works.length, "obras catalogadas"],
            [catalog.artists.length, "artistas"],
            [catalog.techniques.filter((t) => t.count).length, "técnicas"],
            [catalog.decades.length, "décadas de arte"],
          ].map(([n, label]) => (
            <div key={String(label)} data-reveal>
              <p className="font-display text-[3.4rem] leading-none text-ink tnum md:text-[4.6rem]"><span data-cuenta={n}>{Number(n).toLocaleString("es-CR")}</span></p>
              <p className="mt-2 font-sans text-[1.02rem] text-ink-2">{label}</p>
            </div>
          ))}
        </section>

        <section id="decadas" className="scroll-mt-24 pt-12">
          <h2 className="section-head" data-reveal>Recorrer por década</h2>
          <div className="mt-6"><Decadas decades={catalog.decades} /></div>
        </section>

        {/* Ensayo destacado */}
        {lead && featured && (
          <section className="grid gap-10 py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-14">
            <div>
              <p data-reveal="year" className="font-display text-[5.5rem] leading-none text-rojo md:text-[8rem]" aria-hidden>
                {featured.yearNum ?? featured.year}
              </p>
              <p className="kicker mt-4 text-rojo-ink" data-reveal>{lead.kicker ?? "Ensayo"}</p>
              <Link href={`/revista/${lead.slug}`} className="group block" data-reveal>
                <h2 className="mt-2 font-display text-[2.1rem] leading-[1.06] text-ink group-hover:text-rojo-ink md:text-[2.8rem]">{lead.title}</h2>
              </Link>
              <p className="mt-4 font-serif text-[1.06rem] leading-relaxed text-ink-2" data-reveal>{lead.summary}</p>
              <Link data-reveal href={`/revista/${lead.slug}`} className="btn btn-primary mt-6">Leer el ensayo</Link>
            </div>
            <div className="hero-frame paspartu aspect-[4/3]" data-reveal>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={featured.image!.url} alt="" loading="lazy" />
            </div>
          </section>
        )}

        {/* Revista */}
        {articles.length > 0 && (
          <section className="py-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="section-head" data-reveal>
                La revista
              </h2>
              <Link href="/revista" className="font-sans text-[0.95rem] text-ink underline-offset-4 hover:text-rojo-ink hover:underline" data-reveal>
                Todos los ensayos <ArrowUpRight size={12} className="inline" aria-hidden />
              </Link>
            </div>
            <div className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {articles.slice(lead ? 1 : 0, (lead ? 1 : 0) + 3).map((a) => (
                <ArticleCard key={a.slug} article={a} catalog={catalog} />
              ))}
              {articles.length === 1 && <p className="font-serif text-ink-2" data-reveal>Pronto, más ensayos sobre obras y artistas de la colección.</p>}
            </div>
          </section>
        )}

        {/* Obras: carril horizontal que avanza al bajar (en móvil, con el dedo). */}
        <section data-fx="carril" className="relative mt-6" aria-labelledby="titulo-obras">
          <div className="carril-fijo">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
              <h2 id="titulo-obras" className="section-head">Obras de la colección</h2>
              <Link href="/obras-por-titulo" className="font-sans text-[0.95rem] text-ink underline-offset-4 hover:text-rojo-ink hover:underline">
                Ver el catálogo completo <ArrowUpRight size={12} className="inline" aria-hidden />
              </Link>
            </div>
            <div className="pista" data-pista>
              {selection.map((w, i) => (
                <div key={w.id}><WorkCard work={w} catalog={catalog} priority={i < 2} /></div>
              ))}
            </div>
            <div className="mt-8 hidden h-[3px] bg-rule md:block" aria-hidden>
              <div className="h-full origin-left bg-rojo" style={{ transform: "scaleX(var(--p, 0))" }} />
            </div>
          </div>
        </section>

        {/* Artistas */}
        <section className="py-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="section-head" data-reveal>
              Artistas
            </h2>
            <Link href="/artistas" className="font-sans text-[0.95rem] text-ink underline-offset-4 hover:text-rojo-ink hover:underline" data-reveal>
              Índice de la A a la Z <ArrowUpRight size={12} className="inline" aria-hidden />
            </Link>
          </div>
          <ul className="mt-6 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {artists.map((a) => (
              <li key={a.id} data-reveal>
                <Link href={artistHref(a.id)} className="group flex items-baseline justify-between gap-3 border-b border-rule py-3">
                  <span className="font-display text-[1.45rem] leading-tight text-ink group-hover:text-accent-ink">{a.name}</span>
                  <span className="shrink-0 font-sans text-[0.72rem] text-muted tnum">
                    {lifeSpan(a)} · {catalog.worksOf(a.id).length}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Recorridos */}
        {catalog.recorridos.length > 0 && (
          <section className="py-14">
            <h2 className="section-head" data-reveal>
              Recorridos
            </h2>
            <div className="mt-8 grid gap-8 md:grid-cols-2">
              {catalog.recorridos.map((r) => {
                const cover = catalog.work(r.cover ?? r.works[0] ?? "");
                return (
                  <Link key={r.id} href={`/recorridos/${r.id}`} className="group grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" data-reveal>
                    {cover?.image && (
                      <div className="paspartu aspect-square">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={cover.image.thumb ?? cover.image.url} alt={cover.image.alt} loading="lazy" />
                      </div>
                    )}
                    <div className="self-center">
                      <p className="kicker text-rojo-ink">{r.works.length} obras</p>
                      <h3 className="mt-1 font-display text-[1.9rem] leading-tight text-ink group-hover:text-accent-ink">{r.title}</h3>
                      <p className="mt-2 font-serif leading-relaxed text-ink-2">{r.summary}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Explorar */}
        <section className="py-10">
          <h2 className="section-head" data-reveal>
            Explorar por técnica y temática
          </h2>
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <div data-reveal>
              <p className="kicker mb-3 text-muted">Técnicas</p>
              <div className="flex flex-wrap gap-2">
                {catalog.techniques.filter((t) => t.count).map((t) => (
                  <Link key={t.slug} href={techniqueHref(t.path)} className="chip">
                    {t.name} <span className="count">{t.count}</span>
                  </Link>
                ))}
              </div>
            </div>
            <div data-reveal>
              <p className="kicker mb-3 text-muted">Temáticas</p>
              <div className="flex flex-wrap gap-2">
                {catalog.themes.filter((t) => t.count).map((t) => (
                  <Link key={t.slug} href={themeHref(t.slug)} className="chip">
                    {t.name} <span className="count">{t.count}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      </Container>
      </div>
    </ViewTransition>
  );
}
