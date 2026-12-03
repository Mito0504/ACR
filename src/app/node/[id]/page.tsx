import { notFound, permanentRedirect } from "next/navigation";
import { getCatalog, workHref } from "@/lib/catalog";
import { pincelPage, pincelWorkNode } from "@/lib/pincel";

export default async function PincelNode({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) notFound();
  const page = pincelPage(id);
  if (page) permanentRedirect(page);
  const catalog = await getCatalog();
  const work = catalog.workByPincelId(id) ?? catalog.work(pincelWorkNode(id) ?? "");
  if (!work) notFound();
  permanentRedirect(workHref(work));
}
