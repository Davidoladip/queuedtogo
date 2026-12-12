// Production files for an order's personalization: SVG lettering, and auto-digitized DST, PES and JEF.
// Any member of the workspace can download them (they work on orders); access goes through row-level security.
import { getMyWorkspaces, getUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/board";
import { isLetteringType, letteringResponse } from "@/lib/embroidery/files";
import { loadOrderLettering } from "@/lib/embroidery/order";

export async function GET(req: Request, { params }: { params: Promise<{ orgSlug: string; jobId: string; fmt: string }> }) {
  const { orgSlug, jobId, fmt } = await params;
  if (!isLetteringType(fmt)) return new Response("Unknown file type.", { status: 404 });
  const user = await getUser();
  if (!user) return new Response("Sign in first.", { status: 401 });
  const org = (await getMyWorkspaces()).find((w) => w.slug === orgSlug);
  if (!org || !isUuid(jobId)) return new Response("Not found", { status: 404 });
  const data = await loadOrderLettering(await createClient(), org.id, jobId);
  if (!data) return new Response("Not found", { status: 404 });
  const want = new URL(req.url).searchParams.get("field");
  const item = data.items.find((i) => !want || i.fieldId === want);
  if (!item) return new Response("This order has no personalization to letter.", { status: 404 });
  return letteringResponse(item, data.number, fmt);
}
