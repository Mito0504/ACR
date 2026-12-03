import { notFound, permanentRedirect } from "next/navigation";
import { pincelTaxonomy } from "@/lib/pincel";

type Params = Record<string, string | string[] | undefined>;

export default async function PincelTerm({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Params> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const target = pincelTaxonomy(id);
  if (!target) notFound();
  const page = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  permanentRedirect(`${target}${page && /^\d+$/.test(page) ? `?page=${page}` : ""}`);
}
