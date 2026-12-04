import { connection } from "next/server";
import { notFound } from "next/navigation";
import { NotificationsPanel } from "@/components/notify/NotificationsPanel";
import { twilioSetupStatus } from "@/lib/sms";
import { maskPhone } from "@/lib/notify";
import { harnessEnabled } from "@/app/dev/sample";
import { notifyStore } from "./store";
import { devSaveReplyTo, devSaveStage, devSendTest, devSendTestEmail, devSetEmailOn, devSetMyAlerts, devSetTexting } from "./actions";
import { EmailSettings } from "@/components/notify/EmailSettings";
import { emailSetupStatus, maskEmail } from "@/lib/email";

/** Development harness: the Notifications page. ?role=member shows the read-only view. 404 unless QTG_DEV_HARNESS=1. */
export default async function DevNotificationsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await connection();
  if (!harnessEnabled()) notFound();
  const sp = await searchParams;
  const s = notifyStore();
  return (
    <div>
      <div className="view-head"><div><h1>Settings</h1><p>Texts and emails to customers as orders move through your stages, and your own new-order alerts.</p></div></div>
      <NotificationsPanel business="Demo Business" textingOn={s.textingOn} canEdit={sp.role !== "member"} twilio={twilioSetupStatus()}
        stages={structuredClone(s.stages)} log={s.log.map((m) => ({ ...m, to: m.to ? (m.channel === "email" ? maskEmail(m.to) : maskPhone(m.to)) : null }))} siteUrl="http://localhost:3000" jobHref="/dev/board/" timeZone="America/New_York"
        setTexting={devSetTexting} saveStage={devSaveStage} sendTest={devSendTest}
        emailSlot={<EmailSettings status={emailSetupStatus()} emailOn={s.emailOn} replyTo={s.replyTo} myAlerts={s.myAlerts} myEmail="grace@example.com" canEdit={sp.role !== "member"}
          setEmailOn={devSetEmailOn} saveReplyTo={devSaveReplyTo} setMyAlerts={devSetMyAlerts} sendTest={devSendTestEmail} />} />
    </div>
  );
}
