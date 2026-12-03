import sharp, { type Sharp } from "sharp";

export const markedPreview = (name: string) => name.replace(/\.webp$/, "-marca.webp");

/** Genera la copia pública después de orientar y reducir la imagen. Conserva el original aparte. */
export async function publicWebp(image: Sharp, side: number, quality = 86) {
  const { data, info } = await image.rotate()
    .resize({ width: side, height: side, fit: "inside", withoutEnlargement: true })
    .toColourspace("srgb").raw().timeout({ seconds: 10 }).toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const size = Math.min(28, Math.max(9, Math.floor(Math.min(width, height) * 0.04)));
  const margin = Math.max(2, Math.round(size * 0.45));
  const labelWidth = Math.min(width, Math.round(size * 4.4));
  const labelHeight = Math.min(height, Math.round(size * 1.65));
  const label = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${labelWidth}" height="${labelHeight}"><rect width="100%" height="100%" rx="2" fill="#172435" fill-opacity=".75"/><text x="50%" y="70%" text-anchor="middle" fill="white" font-family="sans-serif" font-size="${size}" font-weight="600">arte.cr</text></svg>`);
  return sharp(data, { raw: { width, height, channels } })
    .composite([{ input: label, left: Math.max(0, width - labelWidth - margin), top: Math.max(0, height - labelHeight - margin) }])
    .webp({ quality }).toBuffer();
}
