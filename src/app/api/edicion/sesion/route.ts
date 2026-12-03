import { isAdmin } from "@/lib/auth";
import { SITE } from "@/lib/site";

const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };

export async function GET() {
  if (!(await isAdmin())) return new Response(null, { status: 404, headers });
  return Response.json({ panel: SITE.panel }, { headers });
}
