import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { getCatalog } from "@/lib/catalog";
import { Container, PageHeader } from "@/components/PageHeader";
import { WorkGrid } from "@/components/WorkCard";
import { EditarEnSitio } from "@/components/EditarEnSitio";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const r = (await getCatalog()).recorridos.find((x) => x.id === id);
  return r ? { title: r.title, description: r.summary, alternates: { canonical: `/recorridos/${id}` } } : {};
}

export default async function Recorrido({ params }: Props) {
  const [{ id }, catalog] = await Promise.all([params, getCatalog()]);
  const r = catalog.recorridos.find((x) => x.id === id);
  if (!r) notFound();
  const works = r.works.map((w) => catalog.work(w)).filter((w) => !!w);
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="Recorrido" title={r.title} aside={<p className="tnum">{works.length} obras</p>}>{r.summary}</PageHeader>
        <EditarEnSitio to={`/fichas/recorrido/${id}`} label="Editar este recorrido" />
        <div className="mt-10 max-w-2xl space-y-4 font-serif text-[1.12rem] leading-relaxed text-ink">
          {r.text.map((p, i) => <p key={i} data-reveal>{p}</p>)}
        </div>
        <div className="mt-12"><WorkGrid works={works} catalog={catalog} /></div>
      </Container>
    </ViewTransition>
  );
}
