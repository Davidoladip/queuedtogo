import { notFound } from "next/navigation";
import { FormRenderer } from "@/components/form/FormRenderer";
import { templateByKey } from "@/lib/templates";
import { personalize } from "@/lib/invitations";
import { applyHoliday } from "@/lib/design/holidays-apply";
import { harnessEnabled } from "@/app/dev/sample";

/** Development harness: a personal invitation (wedding template, 2 places). ?holiday=christmas for a holiday look. 404 unless QTG_DEV_HARNESS=1. */
export default async function DevInvite({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!harnessEnabled()) notFound();
  const sp = await searchParams;
  const base = templateByKey("wedding")!.build();
  base.fields.forEach((f) => { if (f.type === "rsvp") f.config.partyMax = 6; });
  if (sp.holiday) applyHoliday(base, sp.holiday);
  const { form, invitee } = personalize(base, { name: "Ada & James Okafor", email: "ada@example.com", party_max: 2 });
  return (
    <div className="pf-page">
      <FormRenderer form={form} assetBase="/dev/assets" mode="live" businessName="Funmi Events" invitee={invitee} />
    </div>
  );
}
