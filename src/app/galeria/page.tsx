import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";
import { ImageOff } from "lucide-react";
import { GalleryNavigation } from "@/components/GalleryNavigation";
import { Container, PageHeader } from "@/components/PageHeader";
import { pageOf, paginate, Pagination, Showing } from "@/components/Pagination";
import { WorkGrid } from "@/components/WorkCard";
import { getCatalog, searchWorks } from "@/lib/catalog";
import { galleryGroups, galleryHref, galleryModes, type GalleryGroup } from "@/lib/galeria";
import { fold, plural } from "@/lib/text";

export const metadata: Metadata = {
  title: "Galería",
  description: "Explore la colección de arte.cr por autor, técnica, temática, década o palabra clave.",
  alternates: { canonical: "/galeria" },
};

const pageSize = 15;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;

function CategoryCard({ group, showVariants }: { group: GalleryGroup; showVariants: boolean }) {
  const { title, href, count, image, variants } = group;
  return (
    <li className="min-w-0" data-reveal>
      <Link href={href} prefetch={false} className="group block">
        <div className="paspartu obra-marco">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image.thumb ?? image.url} alt="" loading="lazy" decoding="async" />
          ) : (
            <ImageOff className="text-muted" size={24} aria-hidden />
          )}
        </div>
        <h3 className="mt-3 font-display text-[1.16rem] leading-snug text-ink [overflow-wrap:anywhere] group-hover:text-rojo-ink">{title}</h3>
        <p className="cartela mt-1">{plural(count, "obra", "obras")}</p>
      </Link>
      {variants?.length ? (
        <details className="mt-2" open={showVariants || undefined}>
          <summary className="link w-fit cursor-pointer py-1 font-sans text-sm">Variantes ({variants.length})</summary>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {variants.map((variant) => (
              <li key={variant.id}>
                <Link href={variant.href} prefetch={false} className="chip">
                  {variant.title} <span className="count">{variant.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </li>
  );
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function GalleryPage({ searchParams }: Props) {
  const [sp, catalog] = await Promise.all([searchParams, getCatalog()]);
  const mode = galleryModes.find(({ id }) => id === first(sp.por)) ?? galleryModes[0];
  const query = first(sp.q)?.trim().slice(0, 120) ?? "";
  const normalized = fold(query);
  const page = pageOf(sp);
  const queryParams = { por: mode.id !== "obras" ? mode.id : undefined, q: query || undefined };

  const works = mode.id === "obras" ? searchWorks(catalog, { titulo: query }) : null;
  const groups = mode.id === "obras" ? null : galleryGroups(catalog, mode.id)
    .filter((group) => !normalized || [group.title, ...(group.searchTerms ?? [])].some((text) => fold(text).includes(normalized)));
  const workPage = works && paginate(works, page, pageSize);
  const groupPage = groups && paginate(groups, page, pageSize);
  const results = workPage ?? groupPage;

  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="Colección" title="Galería" aside={<p className="tnum">{plural(catalog.works.length, "obra catalogada", "obras catalogadas")}</p>} />
        <GalleryNavigation current={mode.id} className="mt-7 border-b border-rule pb-5" />
        <div className="mt-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <form action="/galeria" method="get" role="search" className="w-full max-w-xl">
            {queryParams.por && <input type="hidden" name="por" value={queryParams.por} />}
            <label htmlFor="galeria-busqueda" className="label">{mode.searchLabel}</label>
            <div className="flex items-stretch gap-2">
              <input key={`${mode.id}:${query}`} id="galeria-busqueda" type="search" name="q" defaultValue={query} maxLength={120} className="field min-w-0" />
              <button type="submit" className="btn btn-primary shrink-0">Buscar</button>
            </div>
            {query && <Link href={galleryHref(mode.id)} className="link mt-2 inline-block font-sans text-sm">Limpiar búsqueda</Link>}
          </form>
          <nav aria-label="Índices y búsqueda de la colección" className="flex flex-wrap gap-x-5 gap-y-2 font-sans text-sm">
            <Link href={mode.indexHref} className="link">{mode.indexLabel}</Link>
            <Link href="/busqueda-avanzada" className="link">Búsqueda avanzada</Link>
            <Link href="/recorridos" className="link">Recorridos</Link>
          </nav>
        </div>
        <section className="mt-10" aria-labelledby="resultados-galeria">
          <div className="mb-7 flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="resultados-galeria" className="section-head">{mode.title}</h2>
            {workPage && works && <Showing total={works.length} from={workPage.from} to={workPage.to} />}
            {!!groups?.length && groupPage && (
              <p className="tnum font-sans text-sm text-muted">{groupPage.from}–{groupPage.to} de {groups.length.toLocaleString("es-CR")}</p>
            )}
          </div>
          {workPage && <WorkGrid works={workPage.slice} catalog={catalog} />}
          {groupPage && (groupPage.slice.length ? (
            <ul className="work-grid">
              {groupPage.slice.map((group) => <CategoryCard key={group.id} group={group} showVariants={Boolean(query)} />)}
            </ul>
          ) : (
            <p className="py-12 text-center font-display text-2xl text-muted">No hay categorías que coincidan.</p>
          ))}
          {results && <Pagination pages={results.pages} current={results.current} base="/galeria" params={queryParams} />}
        </section>
      </Container>
    </ViewTransition>
  );
}
