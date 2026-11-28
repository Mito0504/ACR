import Link from "next/link";
import type { Metadata } from "next";
import { ViewTransition } from "react";
import { getCatalog, themeHref } from "@/lib/catalog";
import { Container, PageHeader } from "@/components/PageHeader";

export const revalidate = 60;
export const metadata: Metadata = { title: "Temáticas", description: "Obras de la colección por temática: paisaje, retrato, costumbrista y más." };

export default async function Tematicas() {
  const catalog = await getCatalog();
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="Índice" title="Temáticas">El género o asunto de cada obra, del paisaje al retrato.</PageHeader>
        <ul className="mt-10 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.themes.map((t) => (
            <li key={t.slug} data-reveal>
              <Link href={themeHref(t.slug)} aria-disabled={!t.count} className="group flex items-baseline justify-between gap-3 border-b border-rule py-3 aria-disabled:opacity-45">
                <span className="font-display text-[1.6rem] leading-tight text-ink group-hover:text-accent-ink">{t.name}</span>
                <span className="font-sans text-xs text-muted tnum">{t.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </ViewTransition>
  );
}
