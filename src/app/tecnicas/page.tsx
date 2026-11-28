import Link from "next/link";
import type { Metadata } from "next";
import { ViewTransition } from "react";
import { getCatalog, techniqueHref } from "@/lib/catalog";
import { Container, PageHeader } from "@/components/PageHeader";

export const revalidate = 60;
export const metadata: Metadata = { title: "Técnicas", description: "Obras de la colección por técnica: pintura, escultura, grabado, dibujo y más." };

export default async function Tecnicas() {
  const catalog = await getCatalog();
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="Índice" title="Técnicas">Cada técnica agrupa sus variantes: el óleo y la acuarela dentro de la pintura, la xilografía dentro del grabado.</PageHeader>
        <div className="mt-10 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.techniques.map((t) => (
            <section key={t.slug} className="break-inside-avoid border-t border-rule py-5" data-reveal>
              <h2>
                <Link href={techniqueHref(t.path)} className="group flex items-baseline justify-between gap-3">
                  <span className="font-display text-[1.9rem] leading-tight text-ink group-hover:text-accent-ink">{t.name}</span>
                  <span className="font-sans text-xs text-muted tnum">{t.count}</span>
                </Link>
              </h2>
              {t.children?.length ? (
                <ul className="mt-2 space-y-1">
                  {t.children.map((c) => (
                    <li key={c.path}>
                      <Link href={techniqueHref(c.path)} className="flex items-baseline justify-between gap-3 font-sans text-[0.9rem] text-ink-2 hover:text-ink">
                        <span>{c.name}</span>
                        <span className="text-xs text-muted tnum">{c.count || ""}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>
      </Container>
    </ViewTransition>
  );
}
