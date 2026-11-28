import type { Metadata } from "next";
import { ViewTransition } from "react";
import { getCatalog, parseQuery, searchWorks } from "@/lib/catalog";
import { Container, PageHeader } from "@/components/PageHeader";
import { Results, SearchForm } from "@/components/Results";

export const metadata: Metadata = { title: "Obras por título", description: "Catálogo completo de obras ordenado por título." };
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ObrasPorTitulo({ searchParams }: SP) {
  const [sp, catalog] = await Promise.all([searchParams, getCatalog()]);
  const query = parseQuery(sp);
  const works = searchWorks(catalog, { titulo: query.titulo });
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="Catálogo" title="Obras por título" aside={<p className="tnum">{catalog.works.length.toLocaleString("es-CR")} obras</p>}>
          Todas las obras de la colección en orden alfabético. Escriba una parte del título para filtrar.
        </PageHeader>
        <SearchForm action="/obras-por-titulo" fields={["titulo"]} values={{ titulo: query.titulo }} catalog={catalog} />
        <Results works={works} catalog={catalog} base="/obras-por-titulo" params={sp} />
      </Container>
    </ViewTransition>
  );
}
