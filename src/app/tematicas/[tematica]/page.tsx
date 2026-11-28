import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { getCatalog, searchWorks } from "@/lib/catalog";
import { Container, PageHeader } from "@/components/PageHeader";
import { Results } from "@/components/Results";

type Props = { params: Promise<{ tematica: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = (await getCatalog()).theme((await params).tematica);
  return t ? { title: t.name } : {};
}

export default async function Tematica({ params, searchParams }: Props) {
  const [{ tematica }, sp, catalog] = await Promise.all([params, searchParams, getCatalog()]);
  const theme = catalog.theme(tematica);
  if (!theme) notFound();
  const works = searchWorks(catalog, { tematica });
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="Temática" title={theme.name} aside={<Link href="/tematicas" className="normal-case tracking-normal text-ink hover:text-accent-ink">← Todas las temáticas</Link>} />
        <Results works={works} catalog={catalog} base={`/tematicas/${theme.slug}`} params={sp} />
      </Container>
    </ViewTransition>
  );
}
