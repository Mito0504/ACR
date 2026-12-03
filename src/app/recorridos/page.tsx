import Link from "next/link";
import type { Metadata } from "next";
import { ViewTransition } from "react";
import { getCatalog } from "@/lib/catalog";
import { Container, PageHeader } from "@/components/PageHeader";

export const revalidate = 60;
export const metadata: Metadata = { title: "Recorridos", description: "Selecciones comentadas de obras de la colección." };

export default async function Recorridos() {
  const catalog = await getCatalog();
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="Salas" title="Recorridos">Selecciones comentadas: un hilo para atravesar la colección.</PageHeader>
        <div className="mt-12 grid gap-12 md:grid-cols-2">
          {catalog.recorridos.map((r) => {
            const cover = catalog.work(r.cover ?? r.works[0] ?? "");
            return (
              <Link key={r.id} href={`/recorridos/${r.id}`} className="group block" data-reveal>
                {cover?.image && (
                  <div className="paspartu cubre aspect-[16/10]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={cover.image.url} alt={cover.image.alt} loading="lazy" />
                  </div>
                )}
                <p className="kicker mt-4 text-rojo-ink">{r.works.length} obras</p>
                <h2 className="mt-1 font-display text-[2.2rem] leading-tight text-ink group-hover:text-accent-ink">{r.title}</h2>
                <p className="mt-2 font-serif text-[1.05rem] leading-relaxed text-ink-2">{r.summary}</p>
              </Link>
            );
          })}
        </div>
      </Container>
    </ViewTransition>
  );
}
