import { getCatalog } from "@/lib/catalog";
import { ArticleEditor } from "@/components/admin/ArticleEditor";
import { pickerData } from "@/components/admin/picker-data";

export default async function Crear({ searchParams }: { searchParams: Promise<{ obra?: string; artista?: string }> }) {
  const [sp, catalog] = await Promise.all([searchParams, getCatalog()]);
  return (
    <>
      <h1 className="font-display text-4xl">Nuevo artículo</h1>
      <ArticleEditor {...pickerData(catalog)} initial={{ works: sp.obra ? [sp.obra] : [], artists: sp.artista ? [sp.artista] : [] }} />
    </>
  );
}
