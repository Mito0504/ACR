import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { publicWebp } from "../../src/lib/marca-agua.ts";

const source = new URL("../../data/medios/", import.meta.url);
const publicViews = new URL("../../public/media/", import.meta.url);
const privateViews = new URL("../../medios-teselas/", import.meta.url);
const names = (await readdir(source)).filter((name) => name.endsWith(".webp"));
await Promise.all([mkdir(privateViews, { recursive: true }), mkdir(publicViews, { recursive: true })]);
for (const name of names) {
  const file = new URL(name, source);
  const intermediate = new URL(name, privateViews);
  const thumb = name.endsWith("-sm.webp");
  const image = sharp(await readFile(file), { limitInputPixels: 12_000_000 });
  const { width = 0, height = 0 } = await image.metadata();
  if (!thumb && Math.max(width, height) > 560) await writeFile(intermediate, await publicWebp(image.clone(), 2048, 88));
  else await rm(intermediate, { force: true });
  const view = await publicWebp(image, 560, thumb ? 82 : 88);
  await writeFile(new URL(name, publicViews), view);
}
console.log(`${names.length} vistas públicas con marca de agua.`);
