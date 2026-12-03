// Añade a data/catalogo.json el ancho y alto de cada imagen local (public/…),
// para que las fichas reserven su proporción real. Uso: node scripts/medidas.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import sharp from "sharp";

const ruta = new URL("../data/catalogo.json", import.meta.url);
const datos = JSON.parse(readFileSync(ruta, "utf8"));
let n = 0;
for (const grupo of [datos.works, datos.artists]) {
  for (const item of grupo ?? []) {
    const img = item.image;
    if (!img?.url?.startsWith("/")) continue;
    const archivo = new URL(`../public${img.url}`, import.meta.url);
    if (!existsSync(archivo)) continue;
    const { width, height } = await sharp(archivo.pathname).metadata();
    if (width && height) { img.width = width; img.height = height; n++; }
  }
}
writeFileSync(ruta, JSON.stringify(datos, null, 1) + "\n");
console.log(`Medidas de ${n} imágenes.`);
