// Development harness: production files for a sample job. 404 unless QTG_DEV_HARNESS=1.
import { harnessEnabled } from "@/app/dev/sample";
import { isLetteringType, letteringResponse } from "@/lib/embroidery/files";
import { store } from "../../../store";
import { devLettering } from "../../../lettering";

export async function GET(req: Request, { params }: { params: Promise<{ jobId: string; fmt: string }> }) {
  if (!harnessEnabled()) return new Response("Not found", { status: 404 });
  const { jobId, fmt } = await params;
  const job = store().jobs.find((j) => j.id === jobId);
  if (!job || !isLetteringType(fmt)) return new Response("Not found", { status: 404 });
  const want = new URL(req.url).searchParams.get("field");
  const item = devLettering(job).find((i) => !want || i.fieldId === want);
  if (!item) return new Response("Not found", { status: 404 });
  return letteringResponse(item, job.number, fmt);
}
