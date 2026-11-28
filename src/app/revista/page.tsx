import type { Metadata } from "next";
import { ViewTransition } from "react";
import { getCatalog } from "@/lib/catalog";
import { publishedArticles } from "@/lib/articles";
import { Container, PageHeader } from "@/components/PageHeader";
import { ArticleCard } from "@/components/ArticleCard";

export const revalidate = 60;
export const metadata: Metadata = { title: "Revista", description: "Ensayos sobre obras y artistas de la pinacoteca costarricense." };

export default async function Revista() {
  const [articles, catalog] = await Promise.all([publishedArticles(), getCatalog()]);
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="Revista" title="Ensayos sobre obras y artistas" aside={<p className="tnum">{articles.length} ensayos</p>}>
          Lecturas de cerca: una obra, sus detalles y su contexto; un artista y su recorrido. Cada ensayo enlaza con las fichas del catálogo.
        </PageHeader>
        <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => <ArticleCard key={a.slug} article={a} catalog={catalog} />)}
        </div>
        {!articles.length && <p className="mt-16 text-center font-display text-2xl text-muted">Aún no hay ensayos publicados.</p>}
      </Container>
    </ViewTransition>
  );
}
