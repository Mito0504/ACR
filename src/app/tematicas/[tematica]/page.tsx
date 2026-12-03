import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { getCatalog, searchWorks } from "@/lib/catalog";
import { pincelTheme } from "@/lib/pincel";
import { Container, PageHeader } from "@/components/PageHeader";
import { Results } from "@/components/Results";
import { EditarEnSitio } from "@/components/EditarEnSitio";

type Props = { params: Promise<{ tematica: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).tematica;
  const catalog = await getCatalog();
  const t = catalog.theme(slug) ?? catalog.theme(pincelTheme(slug));
  return t ? { title: t.name } : {};
}

export default async function Tematica({ params, searchParams }: Props) {
  const [{ tematica }, sp, catalog] = await Promise.all([params, searchParams, getCatalog()]);
  const theme = catalog.theme(tematica) ?? catalog.theme(pincelTheme(tematica));
  if (!theme) notFound();
  const works = searchWorks(catalog, { tematica: theme.slug });
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="Temática" title={theme.name} aside={<Link href="/tematicas" className="normal-case tracking-normal text-ink hover:text-accent-ink">← Todas las temáticas</Link>} />
        <EditarEnSitio to={`/fichas/tematica/${theme.slug}`} label="Editar temática" />
        <Results works={works} catalog={catalog} base={`/tematicas/${theme.slug}`} params={sp} />
      </Container>
    </ViewTransition>
  );
}
