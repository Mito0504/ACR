import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { getCatalog } from "@/lib/catalog";
import { Container, PageHeader } from "@/components/PageHeader";
import { Results } from "@/components/Results";

type Props = { params: Promise<{ palabra: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const k = (await getCatalog()).keyword((await params).palabra);
  return k ? { title: `«${k.name}»`, description: `Obras con la palabra clave «${k.name}».` } : {};
}

export default async function Palabra({ params, searchParams }: Props) {
  const [{ palabra }, sp, catalog] = await Promise.all([params, searchParams, getCatalog()]);
  const keyword = catalog.keyword(palabra);
  if (!keyword) notFound();
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="Palabra clave" title={keyword.name} aside={<Link href="/palabras-clave" className="normal-case tracking-normal text-ink hover:text-accent-ink">← Todas las palabras clave</Link>} />
        <Results works={keyword.works} catalog={catalog} base={`/palabras-clave/${keyword.slug}`} params={sp} />
      </Container>
    </ViewTransition>
  );
}
