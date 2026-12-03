import type { Metadata } from "next";
import { ViewTransition } from "react";
import { Container, PageHeader } from "@/components/PageHeader";
import { ContactForm } from "@/components/ContactForm";
import { EditarEnSitio } from "@/components/EditarEnSitio";
import { sitePage } from "@/lib/contenido-sitio";

export const revalidate = 60;
export const metadata: Metadata = { title: "Contacto" };

export default async function Contacto() {
  const page = (await sitePage("contacto"))!;
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="El proyecto" title={page.title}>{page.body}</PageHeader>
        <EditarEnSitio to="/fichas/pagina/contacto" label="Editar esta página" />
        <div className="mt-10"><ContactForm /></div>
      </Container>
    </ViewTransition>
  );
}
