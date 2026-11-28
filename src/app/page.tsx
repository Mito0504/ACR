import Link from "next/link";
import { ViewTransition } from "react";
import { ArrowUpRight, Shuffle } from "lucide-react";
import { getCatalog, artistHref, lifeSpan, techniqueHref, themeHref, workHref } from "@/lib/catalog";
import { publishedArticles } from "@/lib/articles";
import { pieceTransition, step } from "@/lib/motion";
import { Container } from "@/components/PageHeader";
import { Decadas } from "@/components/Decadas";
import { WorkGrid, authorNames } from "@/components/WorkCard";
import { ArticleCard } from "@/components/ArticleCard";
import { Paleta } from "@/components/Paleta";

export const revalidate = 60;

const ROMAN = ["I.", "II.", "III.", "IV.", "V.", "VI."];

export default async function HomePage() {
  const [catalog, articles] = await Promise.all([getCatalog(), publishedArticles()]);
  const lead = articles[0];
  const leadWork = lead ? catalog.work(lead.cover ?? lead.works[0] ?? "") : undefined;
  const featured = leadWork ?? catalog.works.filter((w) => w.image && w.yearNum).sort((a, b) => (a.yearNum ?? 0) - (b.yearNum ?? 0))[0];
  const withImages = catalog.works.filter((w) => w.image && w.id !== featured?.id);
  const selection = withImages.slice(0, 10);
  const artists = [...catalog.artists].sort((a, b) => catalog.worksOf(b.id).length - catalog.worksOf(a.id).length).slice(0, 12);

  const order = [...(articles.length ? ["revista"] : []), "obras", "artistas", ...(catalog.recorridos.length ? ["recorridos"] : []), "explorar"];
  const numeral = (s: string) => ROMAN[order.indexOf(s)];

  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        {/* Presentación y franja de décadas */}
        <section className="pt-10 md:pt-14">
          <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
            <h1 className="max-w-4xl font-display text-[2.8rem] leading-[1.0] text-ink md:text-[4.6rem] [overflow-wrap:anywhere]">
              <span className="emerge"><span>La pinacoteca</span></span>
              <span className="emerge" style={step(1)}>
                <span><em className="text-siena">de Costa Rica</em>, sala por sala</span>
              </span>
            </h1>
            <div className="rise font-sans text-[0.74rem] uppercase leading-relaxed tracking-[0.06em] text-muted md:text-right" style={step(4)}>
              <p className="tnum">
                {catalog.works.length.toLocaleString("es-CR")} obras catalogadas
                <br />
                {catalog.artists.length.toLocaleString("es-CR")} artistas · {articles.length} ensayos
              </p>
              <Link href="/azar" prefetch={false} className="mt-2 inline-flex items-center gap-1.5 normal-case tracking-normal text-ink hover:text-accent-ink">
                <Shuffle size={13} aria-hidden /> Una obra al azar
              </Link>
            </div>
          </div>
          <Paleta className="paleta-intro mt-8" />
          <div id="decadas" className="scroll-mt-24 py-5">
            <p className="rise kicker mb-3 text-muted" style={step(2)}>Recorrer por década</p>
            <Decadas decades={catalog.decades} />
          </div>
        </section>

        {/* Pieza destacada: el año como protagonista */}
        {featured && (
          <section className="grid gap-10 border-t border-rule py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-14">
            <div className="order-2 lg:order-1">
              <p data-reveal="year" className="font-display text-[5.5rem] leading-none text-siena md:text-[8rem]" aria-hidden>
                {featured.yearNum ?? featured.year}
              </p>
              <p className="kicker mt-4 text-muted" data-reveal>{lead ? lead.kicker ?? "Ensayo de la revista" : "Obra destacada"}</p>
              <Link href={lead ? `/revista/${lead.slug}` : workHref(featured)} className="group block" data-reveal>
                <h2 className="mt-2 font-display text-[2.1rem] leading-[1.06] text-ink group-hover:text-accent-ink md:text-[2.8rem]">
                  {lead ? lead.title : <em>{featured.title}</em>}
                </h2>
              </Link>
              <div data-reveal>
                <p className="mt-4 font-serif text-[1.06rem] leading-relaxed text-ink-2">{lead ? lead.summary : featured.description}</p>
                <p className="cartela mt-4">
                  <strong><em>{featured.title}</em></strong> · {authorNames(catalog, featured)}
                </p>
              </div>
              <Link
                data-reveal
                href={lead ? `/revista/${lead.slug}` : workHref(featured)}
                className="mt-6 inline-flex items-center gap-2 border-b border-ink pb-0.5 font-sans text-xs uppercase tracking-[0.06em] text-ink hover:border-accent hover:text-accent-ink"
              >
                {lead ? "Leer el ensayo" : "Ver la ficha"} <ArrowUpRight size={14} aria-hidden />
              </Link>
            </div>
            <Link href={workHref(featured)} className="group order-1 lg:order-2">
              <ViewTransition name={pieceTransition(featured.id)} share="pieza" default="none">
                <div className="paspartu settle aspect-[4/3]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={featured.image!.url} alt={featured.image!.alt} fetchPriority="high" />
                </div>
              </ViewTransition>
              <p className="mt-3 font-sans text-[0.68rem] text-muted">{featured.image?.credit}</p>
            </Link>
          </section>
        )}

        {/* Revista */}
        {articles.length > 0 && (
          <section className="py-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="section-head" data-reveal>
                <span className="font-sans text-sm text-siena">{numeral("revista")}</span> La revista
              </h2>
              <Link href="/revista" className="font-sans text-xs uppercase tracking-[0.06em] text-ink hover:text-accent-ink" data-reveal>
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

        {/* Obras */}
        <section className="py-14">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="section-head" data-reveal>
              <span className="font-sans text-sm text-siena">{numeral("obras")}</span> Obras de la colección
            </h2>
            <Link href="/obras-por-titulo" className="font-sans text-xs uppercase tracking-[0.06em] text-ink hover:text-accent-ink" data-reveal>
              Ver el catálogo completo <ArrowUpRight size={12} className="inline" aria-hidden />
            </Link>
          </div>
          <div className="mt-8">
            <WorkGrid works={selection} catalog={catalog} />
          </div>
        </section>

        {/* Artistas */}
        <section className="py-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="section-head" data-reveal>
              <span className="font-sans text-sm text-siena">{numeral("artistas")}</span> Artistas
            </h2>
            <Link href="/artistas" className="font-sans text-xs uppercase tracking-[0.06em] text-ink hover:text-accent-ink" data-reveal>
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
              <span className="font-sans text-sm text-siena">{numeral("recorridos")}</span> Recorridos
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
                      <p className="kicker text-siena-ink">{r.works.length} obras</p>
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
            <span className="font-sans text-sm text-siena">{numeral("explorar")}</span> Explorar por técnica y temática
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
    </ViewTransition>
  );
}
