import Link from "next/link";
import type { Metadata } from "next";
import { ViewTransition } from "react";
import { getCatalog, keywordHref, parseQuery } from "@/lib/catalog";
import { fold } from "@/lib/text";
import { Container, PageHeader } from "@/components/PageHeader";
import { Results } from "@/components/Results";

export const metadata: Metadata = { title: "Palabras clave", description: "Índice de palabras clave de las obras de la colección." };
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function PalabrasClave({ searchParams }: SP) {
  const [sp, catalog] = await Promise.all([searchParams, getCatalog()]);
  const term = parseQuery(sp).palabras;
  const matching = term ? catalog.keywords.filter((k) => fold(k.name).includes(fold(term))) : catalog.keywords;
  const works = term ? [...new Map(matching.flatMap((k) => k.works).map((w) => [w.id, w])).values()] : [];
  const max = Math.max(1, ...catalog.keywords.map((k) => k.works.length));
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="Índice" title="Palabras clave" aside={<p className="tnum">{catalog.keywords.length} términos</p>}>
          Los temas, motivos y lugares que aparecen en las obras. El tamaño de cada término indica cuántas obras lo llevan.
        </PageHeader>
        <form action="/palabras-clave" method="get" className="mt-8 flex max-w-xl gap-2" data-reveal>
          <input name="palabra_clave" defaultValue={term ?? ""} className="field" placeholder="Filtrar términos, p. ej. café" aria-label="Palabra clave" />
          <button className="btn btn-primary">Buscar</button>
        </form>
        <ul className="mt-8 flex flex-wrap items-baseline gap-x-5 gap-y-2" data-reveal>
          {matching.map((k) => (
            <li key={k.slug}>
              <Link href={keywordHref(k.name)} className="font-display leading-tight text-ink hover:text-accent-ink" style={{ fontSize: `${1.05 + (k.works.length / max) * 1.4}rem` }}>
                {k.name}
                <sup className="ml-0.5 font-sans text-[0.62rem] text-muted tnum">{k.works.length}</sup>
              </Link>
            </li>
          ))}
          {!matching.length && <li className="font-serif text-ink-2">Ningún término coincide con «{term}».</li>}
        </ul>
        {term && works.length > 0 && <Results works={works} catalog={catalog} base="/palabras-clave" params={sp} />}
      </Container>
    </ViewTransition>
  );
}
