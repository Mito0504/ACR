#!/usr/bin/env node
// Revisa o convierte una exportación del catálogo (CSV de FileMaker/PINCEL o JSON)
// al formato de data/catalogo.json, sin tocar el sitio. Para publicar una
// importación, use el panel (/Mito0504/catalogo), que la guarda en el bucket.
//
//   npm run catalogo:revisar -- exportacion.csv
//   npm run catalogo:importar -- exportacion.csv salida.json
import { readFile, writeFile } from "node:fs/promises";
import { parseImport, validateImport } from "../src/lib/catalog-import.ts";

const args = process.argv.slice(2).filter((a) => a !== "--revisar");
const review = process.argv.includes("--revisar");
const [input, output] = args;
if (!input) {
  console.error("Uso: node --experimental-strip-types scripts/catalogo.mjs <archivo.csv|json> [salida.json] [--revisar]");
  process.exit(2);
}
const base = JSON.parse(await readFile(new URL("../data/catalogo.json", import.meta.url), "utf8"));
const { data, warnings } = parseImport(await readFile(input, "utf8"), base);
const report = validateImport(data, base, warnings);
console.log(`${report.works} obras (${report.newWorks} nuevas) · ${report.artists} artistas`);
for (const e of report.errors) console.log(`ERROR  ${e}`);
for (const w of report.warnings) console.log(`aviso  ${w}`);
if (review || report.errors.length) process.exit(report.errors.length ? 1 : 0);
const target = output ?? "catalogo-importado.json";
await writeFile(target, JSON.stringify(data, null, 1));
console.log(`Escrito ${target}. Súbalo en el panel (Catálogo) para publicarlo.`);
