import { Masthead } from "@/components/ui/Masthead";
import { MoneyFlow } from "@/components/art/Art";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { harnessEnabled } from "@/app/dev/sample";
import { DemoPayments } from "./DemoPayments";
import "@/components/billing/billing.css";
import "@/components/payments/payments.css";

/**
 * Development harness: the Get paid page with sample data. 404 unless QTG_DEV_HARNESS=1.
 * ?state=none|pending|restricted|active|square|disconnected  &role=owner|admin|member  &allowed=1  &nosquare=1  &comped=1
 */
export default async function DevPaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await connection();
  if (!harnessEnabled()) notFound();
  const sp = await searchParams;
  return (
    <div>
      <Masthead sec="payments" art={null} title={<>Get <em>paid</em></>} lede="Connect your own Stripe or Square account to sell tickets and take pre-paid orders."><div className="pay-flow"><MoneyFlow /><div className="pay-flow-l"><span>Buyer pays</span><span>Your Stripe or Square account</span><span>Your bank</span></div></div></Masthead>
      <DemoPayments state={sp.state ?? "none"} role={(["owner", "admin", "member"] as const).find((r) => r === sp.role) ?? "owner"}
        allowed={sp.allowed === "1"} nosquare={sp.nosquare === "1"} comped={sp.comped === "1"} />
    </div>
  );
}
