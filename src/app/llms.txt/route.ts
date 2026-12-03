import { SITE } from "@/lib/site";

export function GET() {
  const link = (path: string) => new URL(path, SITE.url).href;
  const text = [
    "# arte.cr",
    "",
    "> Pinacoteca digital del arte costarricense. Las fichas identifican autoría, técnica, fecha, colección y fuentes cuando están documentadas.",
    "",
    "## Catálogo y fuentes",
    `- [Galería por categorías](${link("/galeria")}): obras, artistas, técnicas, temáticas, décadas y palabras clave.`,
    `- [Índice de artistas](${link("/artistas")}): perfiles y sus obras.`,
    `- [Cronología](${link("/obras-por-anio")}): catálogo de obras fechadas.`,
    `- [Revista](${link("/revista")}): ensayos con bibliografía y referencias.`,
    `- [Créditos](${link("/creditos")}): procedencia y condiciones de reutilización de los contenidos.`,
    `- [Mapa XML](${link("/sitemap.xml")}): direcciones canónicas de las fichas publicadas.`,
    "",
  ].join("\n");
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
