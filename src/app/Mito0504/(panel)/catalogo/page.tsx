import { getCatalog } from "@/lib/catalog";
import { ImportForm } from "@/components/admin/ImportForm";

export default async function Catalogo() {
  const catalog = await getCatalog();
  return (
    <>
      <h1 className="font-display text-4xl">Catálogo</h1>
      <p className="mt-3 max-w-2xl font-serif text-ink-2">
        {catalog.works.length.toLocaleString("es-CR")} obras y {catalog.artists.length.toLocaleString("es-CR")} artistas. Importe la exportación de FileMaker o de PINCEL (CSV con encabezados o JSON con el formato de <code>data/catalogo.json</code>). Primero se revisa; luego se aplica. Cada aplicación guarda un respaldo de la importación anterior.
      </p>
      <details className="mt-4 max-w-2xl font-sans text-sm text-ink-2">
        <summary className="cursor-pointer text-ink">Columnas reconocidas del CSV</summary>
        <p className="mt-2">id · titulo · autor (varios separados por «;», como «Amighetti, Francisco») · tecnica («Pintura / Óleo») · detalle_tecnica · anio · medidas · tematica · otros_datos · palabras_clave (separadas por « - » o «,») · imagen (HTTPS o /media/…) · credito · licencia · coleccion · descripcion · pincel_id</p>
      </details>
      <ImportForm />
    </>
  );
}
