import { NextResponse } from "next/server";
import { getCatalog, workHref } from "@/lib/catalog";

export const dynamic = "force-dynamic";

/** Una obra al azar (de las que tienen imagen). */
export async function GET(request: Request) {
  const catalog = await getCatalog();
  const pool = catalog.works.filter((w) => w.image);
  const list = pool.length ? pool : catalog.works;
  const work = list[Math.floor(Math.random() * list.length)];
  return NextResponse.redirect(new URL(work ? workHref(work) : "/", request.url), { status: 307, headers: { "Cache-Control": "no-store" } });
}
