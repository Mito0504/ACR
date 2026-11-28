import type { Metadata } from "next";
import { ViewTransition } from "react";
import { SITE } from "@/lib/site";
import { Container, PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Créditos" };

export default function Creditos() {
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="El proyecto" title="Créditos" />
        <dl className="ficha mt-10 max-w-2xl" data-reveal>
          <dt>Dirección</dt><dd>{SITE.owner}</dd>
          <dt>Catálogo de origen</dt><dd>PINCEL — Pinacoteca Costarricense Electrónica, de María E. Guardia Yglesias, con el apoyo de la Universidad de Costa Rica.</dd>
          <dt>Tipografía</dt><dd>Instrument Serif, Source Serif 4 y DM Sans (SIL Open Font License).</dd>
          <dt>Imágenes</dt><dd>Cada ficha consigna el autor, la institución o el repositorio de origen y la licencia de la imagen.</dd>
          <dt>Textos</dt><dd>Creative Commons Atribución 4.0 Internacional, salvo indicación en contrario.</dd>
        </dl>
      </Container>
    </ViewTransition>
  );
}
