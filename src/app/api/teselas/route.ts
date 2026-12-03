import { tilePlan } from "@/lib/teselas";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  try {
    const plan = await tilePlan(params.get("imagen") ?? "", Number(params.get("nivel") ?? 0));
    if (!plan) return new Response(null, { status: 404 });
    return Response.json(plan, { headers: { "Cache-Control": "public, max-age=900" } });
  } catch (error) {
    console.error("No se pudo preparar el visor por teselas", error);
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
