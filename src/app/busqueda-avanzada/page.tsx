import type { Metadata } from "next";
import { ViewTransition } from "react";
import { getCatalog, hasFilters, parseQuery, searchWorks, usesLegacyFilters } from "@/lib/catalog";
import { Container, PageHeader } from "@/components/PageHeader";
import { Results, SearchForm } from "@/components/Results";

export const metadata: Metadata = { title: "Búsqueda avanzada", description: "Busque obras por artista, técnica, temática, palabras clave, años y título." };
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function BusquedaAvanzada({ searchParams }: SP) {
  const [sp, catalog] = await Promise.all([searchParams, getCatalog()]);
  const query = parseQuery(sp, catalog);
  const active = hasFilters(query) || usesLegacyFilters(sp);
  const works = active ? searchWorks(catalog, query) : [];
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="Consulta" title="Búsqueda avanzada">
          Combine los criterios que necesite: todos deben cumplirse a la vez.
        </PageHeader>
        <SearchForm
          action="/busqueda-avanzada"
          fields={["q", "artista", "tecnica", "tematica", "palabras", "anios", "titulo", "orden"]}
          values={{ ...query, orden: query.orden }}
          catalog={catalog}
        />
        {active ? (
          <Results works={works} catalog={catalog} base="/busqueda-avanzada" params={sp} />
        ) : (
          <p className="mt-12 text-center font-display text-2xl text-muted" data-reveal>Elija al menos un criterio para ver resultados.</p>
        )}
      </Container>
    </ViewTransition>
  );
}
