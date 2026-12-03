export const PHOTO_TYPES = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  tiff: "image/tiff",
  gif: "image/gif",
} as const;

export type PhotoFormat = keyof typeof PHOTO_TYPES;

const media = "/medios/fotos/";
export const photoIdPattern = /^[a-f0-9]{64}$/;
export const publicViewPattern = /^\/medios\/fotos\/[a-f0-9]{64}\/(?:miniatura|vista)\.webp$/;
export const originalUrlPattern = /^\/medios\/fotos\/[a-f0-9]{64}\/original\.(?:jpg|png|webp|avif|tiff|gif)$/;

export function photoUrls(id: string, format: PhotoFormat) {
  const base = `${media}${id}/`;
  return { thumb: `${base}miniatura.webp`, url: `${base}vista.webp`, original: `${base}original.${format}` };
}
