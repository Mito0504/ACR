import { getCatalog } from "@/lib/catalog";
import { getPortada, urlMedio } from "@/lib/portada";
import { authorNames } from "@/components/WorkCard";
import { PortadaEditor } from "@/components/admin/PortadaEditor";
import { publicViewPattern, photoUrls } from "@/lib/foto-rutas";
import { readArchivedPhoto } from "@/lib/archivo-fotos";

export default async function PortadaPanel() {
  const [catalog, portada] = await Promise.all([getCatalog(), getPortada()]);
  const id = portada.imagen && publicViewPattern.test(portada.imagen) ? portada.imagen.split("/")[3] : undefined;
  const archive = id ? await readArchivedPhoto(id) : null;
  const obras = catalog.works
    .filter((w) => w.image)
    .map((w) => ({ id: w.id, titulo: w.title, autor: authorNames(catalog, w), miniatura: w.image!.thumb ?? w.image!.url }))
    .sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));
  return (
    <>
      <h1 className="font-display text-4xl">Portada</h1>
      <p className="mt-2 max-w-2xl font-serif text-ink-2">
        La primera pantalla de la página de inicio: una obra a sangre, con el título encima. Los cambios se publican al guardar.
      </p>
      {id && archive && <a className="btn mt-4" href={photoUrls(id, archive.format).original}>Descargar original de portada</a>}
      <PortadaEditor inicial={portada} obras={obras} imagenActual={portada.imagen ? urlMedio(portada.imagen) : undefined} />
    </>
  );
}
