import { Masthead } from "@/components/ui/Masthead";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { harnessEnabled } from "@/app/dev/sample";
import { DemoBilling } from "./DemoBilling";
import "@/components/billing/billing.css";

/**
 * Development harness: the Billing page with sample data. 404 unless QTG_DEV_HARNESS=1.
 * ?state=none|free|trial|active|annual|booked|pastdue|cancelling|comped  &member=1  &off=1 (payments not connected)  &checkout=plan|pass|cancelled
 */
export default async function DevBillingPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await connection();
  if (!harnessEnabled()) notFound();
  const sp = await searchParams;
  return (
    <div>
      <Masthead sec="billing" art="rings" title={<>Plan &amp; <em>billing</em></>} lede="Your plan, what you've used this month, and event passes." />
      <DemoBilling state={sp.state ?? "free"} member={sp.member === "1"} off={sp.off === "1"} norsvp={sp.norsvp === "1"} passForm={sp.form}
        checkout={(["plan", "pass", "pending", "cancelled"] as const).find((c) => c === sp.checkout) ?? null} />
    </div>
  );
}
