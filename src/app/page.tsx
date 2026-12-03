import Link from "next/link";
import type { Metadata } from "next";
import { ViewTransition } from "react";
import { ArrowUpRight } from "lucide-react";
import { getCatalog } from "@/lib/catalog";
import { publishedArticles } from "@/lib/articles";
import { Container } from "@/components/PageHeader";
import { Decadas } from "@/components/Decadas";
import { WorkCard } from "@/components/WorkCard";
import { ArticleCard } from "@/components/ArticleCard";
import { Portada } from "@/components/Portada";
import { GalleryNavigation } from "@/components/GalleryNavigation";
import { getPortada } from "@/lib/portada";

export const revalidate = 60;
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [catalog, articles, portada] = await Promise.all([getCatalog(), publishedArticles(), getPortada()]);
  const lead = articles[0];
  const leadWork = lead ? catalog.work(lead.cover ?? lead.works[0] ?? "") : undefined;
  const featured = leadWork ?? catalog.works.filter((w) => w.image && w.yearNum).sort((a, b) => (a.yearNum ?? 0) - (b.yearNum ?? 0))[0];
  const selection = catalog.works.filter((w) => w.image && w.id !== featured?.id).slice(0, 5);
  const recentStart = lead && featured ? 1 : 0;
  const recent = articles.slice(recentStart, recentStart + 2);

  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <div>
        <Portada
          config={portada.imagen || (portada.obra && catalog.work(portada.obra)) ? portada : { ...portada, obra: featured?.id }}
          catalog={catalog}
          cifras={`${catalog.works.length.toLocaleString("es-CR")} obras · ${catalog.artists.length.toLocaleString("es-CR")} artistas · ${articles.length} ensayos`}
        />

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

        <section className="border-b border-rule py-8" aria-labelledby="explorar-galeria">
          <div className="flex flex-wrap items-baseline justify-between gap-3" data-reveal>
            <h2 id="explorar-galeria" className="font-display text-2xl text-ink">
              <Link href="/galeria" className="hover:text-rojo-ink">Explorar la galería</Link>
            </h2>
            {catalog.recorridos.length > 0 && <Link href="/recorridos" className="link font-sans text-sm">Recorridos</Link>}
          </div>
          <GalleryNavigation className="mt-4" />
        </section>

        <section id="decadas" className="scroll-mt-24 pt-12">
          <h2 className="section-head" data-reveal>Recorrer por década</h2>
          <div className="mt-6"><Decadas decades={catalog.decades} works={catalog.works} /></div>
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
            {featured.image && (
              <div className="hero-frame paspartu cubre expande aspect-[4/3]" data-fx="entrada">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={featured.image.url} alt="" loading="lazy" />
              </div>
            )}
          </section>
        )}

        {/* Revista */}
        {recent.length > 0 && (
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
              {recent.map((a) => (
                <ArticleCard key={a.slug} article={a} catalog={catalog} />
              ))}
            </div>
          </section>
        )}

        {/* Obras: carril horizontal que avanza al bajar (en móvil, con el dedo). */}
        {selection.length > 0 && <section data-fx="carril" className="relative mt-6" aria-labelledby="titulo-obras">
          <div className="carril-fijo">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
              <h2 id="titulo-obras" className="section-head">Obras de la colección</h2>
              <Link href="/galeria" className="font-sans text-[0.95rem] text-ink underline-offset-4 hover:text-rojo-ink hover:underline">
                Ver la galería completa <ArrowUpRight size={12} className="inline" aria-hidden />
              </Link>
            </div>
            <div className="pista" data-pista>
              {selection.map((w) => (
                <WorkCard key={w.id} work={w} catalog={catalog} />
              ))}
            </div>
            <div className="mt-8 hidden h-[3px] bg-rule md:block" aria-hidden>
              <div className="h-full origin-left bg-azul" style={{ transform: "scaleX(var(--p, 0))" }} />
            </div>
          </div>
        </section>}
      </Container>
      </div>
    </ViewTransition>
  );
}
