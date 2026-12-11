import { Masthead } from "@/components/ui/Masthead";
import type { Metadata } from "next";
import { canManage, requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadBoard } from "@/lib/board-data";
import { todayIn } from "@/lib/board";
import { moveJob } from "@/server/actions/jobs";
import { Board } from "@/components/board/Board";

export const metadata: Metadata = { title: "Production board" };

export default async function BoardPage({ params, searchParams }: { params: Promise<{ orgSlug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { orgSlug } = await params;
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).slice(0, 120) : undefined);
  const { user, org } = await requireWorkspace(orgSlug);
  const supabase = await createClient();
  const data = await loadBoard(supabase, org.id);

  return (
    <>
      <Masthead sec="board" art="blueprint" title={<>Production <em>board</em></>}
        lede={<>New orders land in {data.stages[0]?.name ?? "the first stage"}. Drag a job to move it, or use its arrow. Open a job to assign it, set a due date or add notes.</>} />
      <Board
        stages={data.stages}
        jobs={data.jobs}
        members={data.members}
        forms={data.forms}
        me={user.id}
        today={todayIn(org.timezone)}
        jobHref={`/w/${org.slug}/board/`}
        stagesHref={`/w/${org.slug}/board/stages`}
        move={moveJob.bind(null, org.slug)}
        filters={{ form: one("form"), who: one("who"), q: one("q") }}
      />
      {data.truncated && <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>Showing the newest 500 jobs. Use Submissions to find older orders.</p>}
      {!canManage(org.role) && <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>Owners and admins can rename, reorder and add stages.</p>}
    </>
  );
}
