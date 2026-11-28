import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { artistFromName, mergeImports, parseCsv, parseImport, validateImport } from "../src/lib/catalog-import.ts";
import { fold, slugify } from "../src/lib/text.ts";

const base = JSON.parse(readFileSync(new URL("../data/catalogo.json", import.meta.url), "utf8"));

test("slugify y fold quitan tildes", () => {
  assert.equal(slugify("Óleo sobre tela"), "oleo-sobre-tela");
  assert.equal(fold("Mesón"), "meson");
});

test("los artistas se nombran como en PINCEL", () => {
  assert.deepEqual(artistFromName("Amighetti, Francisco"), { id: "amighetti-francisco", name: "Francisco Amighetti", sortName: "Amighetti, Francisco" });
  const foreign = artistFromName("Villa, Aleardo (extranjero)");
  assert.equal(foreign.id, "villa-aleardo-extranjero");
  assert.equal(foreign.foreign, true);
  assert.equal(foreign.sortName, "Villa, Aleardo");
});

test("CSV con comillas, punto y coma y saltos de línea", () => {
  const rows = parseCsv('titulo;autor;otros_datos\n"Adolescente";"Amighetti, Francisco";"Marco ""Casa del Arte""\nsegunda línea"\n');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].autor, "Amighetti, Francisco");
  assert.equal(rows[0].otros_datos, 'Marco "Casa del Arte"\nsegunda línea');
});

test("una fila de PINCEL se convierte en obra con técnica, temática y año", () => {
  const csv = [
    "id,titulo,autor,tecnica,detalle_tecnica,anio,medidas,tematica,palabras_clave",
    'adolescente,Adolescente,"Amighetti, Francisco",Pintura / Óleo,sobre tabla,1950 circa.,74 x 50 cm,Composición con figura,Mujer - Joven',
  ].join("\n");
  const { data, warnings } = parseImport(csv, base);
  assert.deepEqual(warnings, []);
  const [w] = data.works!;
  assert.equal(w.technique, "pintura/oleo");
  assert.equal(w.support, "sobre tabla");
  assert.equal(w.yearNum, 1950);
  assert.equal(w.theme, "composicion-con-figura");
  assert.deepEqual(w.keywords, ["Mujer", "Joven"]);
  assert.deepEqual(w.artists, ["amighetti-francisco"]);
  assert.equal(validateImport(data, base).errors.length, 0);
});

test("la revisión detecta repetidos, autores sin ficha e imágenes inseguras", () => {
  const report = validateImport(
    { works: [
      { id: "a", title: "A", artists: ["nadie"] },
      { id: "a", title: "A2", artists: [], image: { url: "http://x/y.jpg", alt: "" } },
    ] },
    base,
  );
  assert.equal(report.errors.length, 3);
});

test("una importación nueva reemplaza por identificador sin perder las anteriores", () => {
  const merged = mergeImports({ works: [{ id: "a", title: "Viejo", artists: [] }, { id: "b", title: "B", artists: [] }] }, { works: [{ id: "a", title: "Nuevo", artists: [] }] });
  assert.deepEqual(merged.works!.map((w) => w.title), ["Nuevo", "B"]);
});
