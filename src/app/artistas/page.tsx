import type { Metadata } from "next";
import { ArtistDirectory } from "@/components/ArtistDirectory";
import { getCatalog } from "@/lib/catalog";

export const revalidate = 60;
export const metadata: Metadata = { title: "Artistas", description: "Galería e índice alfabético de artistas de la pinacoteca costarricense." };

export default async function ArtistasPage() {
  return <ArtistDirectory catalog={await getCatalog()} />;
}
