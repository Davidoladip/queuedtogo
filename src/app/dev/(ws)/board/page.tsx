import { Masthead } from "@/components/ui/Masthead";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Board } from "@/components/board/Board";
import { todayIn } from "@/lib/board";
import { harnessEnabled } from "@/app/dev/sample";
import { DEV_ME, boardJobs, store } from "./store";
import { devMoveJob } from "./actions";

/** Development harness: the production board with in-memory jobs. 404 unless QTG_DEV_HARNESS=1. */
export default async function DevBoardPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await connection();
  const sp = await searchParams;
  if (!harnessEnabled()) notFound();
  const s = store();
  return (
    <div>
      <Masthead sec="board" art="blueprint" title={<>Production <em>board</em></>}
        lede={<>New orders land in New order. Drag a job to move it, or use its arrow. Open a job to assign it, set a due date or add notes.</>} />
      <Board stages={structuredClone(s.stages)} jobs={structuredClone(boardJobs())} members={s.members}
        forms={[{ id: "00000000-0000-4000-8d00-000000000001", title: "Food Fest" }]} me={DEV_ME} today={todayIn("America/New_York")}
        jobHref="/dev/board/" stagesHref="/dev/board/stages" move={devMoveJob} refreshEvery={5} filters={{ form: sp.form, who: sp.who, q: sp.q }} />
    </div>
  );
}
