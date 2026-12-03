import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { getCatalog, searchWorks, techniqueHref } from "@/lib/catalog";
import { Container, PageHeader } from "@/components/PageHeader";
import { Results } from "@/components/Results";
import { EditarEnSitio } from "@/components/EditarEnSitio";

type Props = { params: Promise<{ ruta: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = (await getCatalog()).technique((await params).ruta.join("/"));
  return found ? { title: found.parent ? `${found.parent.name}: ${found.node.name}` : found.node.name } : {};
}

export default async function Tecnica({ params, searchParams }: Props) {
  const [{ ruta }, sp, catalog] = await Promise.all([params, searchParams, getCatalog()]);
  if (ruta.length > 2) notFound();
  const path = ruta.join("/");
  const found = catalog.technique(path);
  if (!found) notFound();
  const works = searchWorks(catalog, { tecnica: path });
  const family = found.parent ?? found.node;
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker={found.parent ? `Técnica · ${found.parent.name}` : "Técnica"} title={found.node.name} aside={<p className="tnum">{works.length.toLocaleString("es-CR")} obras</p>} />
        <EditarEnSitio to={`/fichas/tecnica/${encodeURIComponent(path)}`} label="Editar técnica" />
        {family.children?.length ? (
          <nav aria-label="Variantes" className="mt-8 flex flex-wrap gap-2" data-reveal>
            <Link href={techniqueHref(family.path)} className="chip" data-active={!found.parent}>Todas <span className="count">{family.count}</span></Link>
            {family.children.filter((c) => c.count).map((c) => (
              <Link key={c.path} href={techniqueHref(c.path)} className="chip" data-active={c.path === path}>{c.name} <span className="count">{c.count}</span></Link>
            ))}
          </nav>
        ) : null}
        <Results works={works} catalog={catalog} base={techniqueHref(path)} params={sp} />
      </Container>
    </ViewTransition>
  );
}
