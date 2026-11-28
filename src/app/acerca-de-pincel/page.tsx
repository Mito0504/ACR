import Link from "next/link";
import type { Metadata } from "next";
import { ViewTransition } from "react";
import { getCatalog } from "@/lib/catalog";
import { SITE } from "@/lib/site";
import { Container, PageHeader } from "@/components/PageHeader";

export const revalidate = 60;
export const metadata: Metadata = { title: "Acerca de", description: "Qué es arte.cr y cómo se relaciona con PINCEL, la Pinacoteca Costarricense Electrónica." };

export default async function Acerca() {
  const catalog = await getCatalog();
  return (
    <ViewTransition enter="pagina" exit="pagina" default="none">
      <Container>
        <PageHeader kicker="El proyecto" title="Acerca de arte.cr" />
        <div className="wiki-content mt-10 max-w-2xl">
          <p>
            arte.cr es una pinacoteca digital del arte costarricense. Reúne fichas de obras y de artistas que pueden consultarse por título, año, técnica, temática y palabras clave, y una revista con ensayos que miran de cerca algunas obras y trayectorias.
          </p>
          <p>
            El sitio continúa el trabajo de PINCEL, la Pinacoteca Costarricense Electrónica: conserva su organización del catálogo y sus direcciones (por ejemplo, <code>/artistas/apellido-nombre</code>) para que los enlaces existentes sigan funcionando.
          </p>
          <h2 id="la-coleccion">La colección</h2>
          <p>
            Hoy el catálogo reúne {catalog.works.length.toLocaleString("es-CR")} obras de {catalog.artists.length.toLocaleString("es-CR")} artistas. Cada ficha indica su fuente y, cuando hay imagen, su crédito y su licencia.
          </p>
          <h2 id="sitio-hermano">Un sitio hermano</h2>
          <p>
            arte.cr comparte criterios editoriales y de diseño con <a href={SITE.sister.url}>{SITE.sister.name}</a>, dedicado a la historia de Costa Rica. Los dos sitios se enlazan cuando una obra ilumina un episodio histórico o un acontecimiento explica una obra.
          </p>
          <p>
            Para correcciones, propuestas de obras o permisos de imágenes, escríbanos desde la página de <Link href="/contacto">contacto</Link>.
          </p>
        </div>
      </Container>
    </ViewTransition>
  );
}
