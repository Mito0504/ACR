import type { Metadata } from "next";
import { ViewTransition } from "react";
import { Container, PageHeader } from "@/components/PageHeader";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = { title: "Contacto" };

export default function Contacto() {
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="El proyecto" title="Contacto">Correcciones a una ficha, propuestas de obras, permisos de imágenes o comentarios sobre la revista.</PageHeader>
        <div className="mt-10"><ContactForm /></div>
      </Container>
    </ViewTransition>
  );
}
