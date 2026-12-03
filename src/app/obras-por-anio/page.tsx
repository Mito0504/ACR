import type { Metadata } from "next";
import { ViewTransition } from "react";
import { getCatalog, parseQuery, searchWorks } from "@/lib/catalog";
import { Container, PageHeader } from "@/components/PageHeader";
import { Results, SearchForm } from "@/components/Results";
import { Decadas } from "@/components/Decadas";

export const metadata: Metadata = { title: "Cronología", description: "Obras de la colección ordenadas por año, con filtro por periodo." };
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ObrasPorAnio({ searchParams }: SP) {
  const [sp, catalog] = await Promise.all([searchParams, getCatalog()]);
  const query = parseQuery(sp);
  const orden = query.orden ?? "anio-asc";
  const dated = catalog.works.filter((w) => w.yearNum);
  const works = searchWorks(catalog, { desde: query.desde, hasta: query.hasta, orden }, dated);
  const active = query.desde && query.hasta && query.hasta - query.desde === 9 && query.desde % 10 === 0 ? query.desde : undefined;
  const range = catalog.yearRange;
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="Cronología" title="Obras por año" aside={range && <p className="tnum">{range[0]}–{range[1]}<br />{dated.length.toLocaleString("es-CR")} obras fechadas</p>}>
          Recorra la colección en el tiempo. Elija una década o escriba un periodo; las obras sin fecha («Sfch») se consultan por título o por artista.
        </PageHeader>
        <div className="mt-8"><Decadas decades={catalog.decades} active={active} works={catalog.works} /></div>
        <SearchForm action="/obras-por-anio" fields={["anios", "orden"]} values={{ desde: query.desde, hasta: query.hasta, orden }} catalog={catalog} />
        <Results works={works} catalog={catalog} base="/obras-por-anio" params={sp} />
      </Container>
    </ViewTransition>
  );
}
