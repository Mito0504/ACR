import type { Metadata } from "next";
import { ViewTransition } from "react";
import { SITE } from "@/lib/site";
import { edition, type PageContent } from "@/lib/ediciones";
import { renderArticle } from "@/lib/markdown";
import { getCatalog } from "@/lib/catalog";
import { Container, PageHeader } from "@/components/PageHeader";
import { Compartir } from "@/components/Compartir";
import { EditarEnSitio } from "@/components/EditarEnSitio";

export const revalidate = 60;
export const metadata: Metadata = { title: "Créditos" };

export default async function Creditos() {
  const page = (await edition("pagina", "creditos"))?.current.value as PageContent | undefined;
  const title = page?.title ?? "Créditos";
  const body = page && renderArticle(page.body, await getCatalog()).html;
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="El proyecto" title={title} />
        <EditarEnSitio to="/fichas/pagina/creditos" label="Editar esta página" />
        {body !== undefined ? <div className="wiki-content mt-10 max-w-2xl" dangerouslySetInnerHTML={{ __html: body }} /> : <dl className="ficha mt-10 max-w-2xl" data-reveal>
          <dt>Dirección</dt><dd>{SITE.owner}</dd>
          <dt>Catálogo de origen</dt><dd>PINCEL — Pinacoteca Costarricense Electrónica, de María E. Guardia Yglesias, con el apoyo de la Universidad de Costa Rica.</dd>
          <dt>Tipografía</dt><dd>Instrument Serif, Source Serif 4 y DM Sans (SIL Open Font License).</dd>
          <dt>Imágenes</dt><dd>Cada ficha consigna el autor, la institución o el repositorio de origen y la licencia de la imagen.</dd>
          <dt>Textos</dt><dd>Creative Commons Atribución 4.0 Internacional, salvo indicación en contrario.</dd>
        </dl>}
        <Compartir title={title} />
      </Container>
    </ViewTransition>
  );
}
