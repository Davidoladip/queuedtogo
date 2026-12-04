import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AvatarField } from "@/components/account/AvatarField";
import { harnessEnabled } from "@/app/dev/sample";

/** Development harness: the signed-in workspace frame with sample data. 404 unless QTG_DEV_HARNESS=1. */
export default async function DevShellPage() {
  await connection();
  if (!harnessEnabled()) notFound();
  return (
    <>
      <div className="view-head"><div><h1>Workspace frame</h1><p>The sidebar, business switcher and account menu with sample data.</p></div></div>
      <section className="panel" style={{ maxWidth: 560 }}><AvatarField name="David Oladipupo" email="david.oladipupo@example.com" path={null} demo /></section>
    </>
  );
}
