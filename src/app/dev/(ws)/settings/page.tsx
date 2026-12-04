import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Building2, MessageSquare, Trash2, UserRound, Users } from "lucide-react";
import { Masthead } from "@/components/ui/Masthead";
import { SubTabs } from "@/components/shell/SubTabs";
import { AvatarField } from "@/components/account/AvatarField";
import { BusinessForm, InviteForm, MemberRow, ProfileForm } from "@/app/w/[orgSlug]/settings/SettingsForms";
import { harnessEnabled } from "@/app/dev/sample";

/** Development harness: Settings with a sample business (forms render; nothing is saved). */
export default async function DevSettings() {
  await connection();
  if (!harnessEnabled()) notFound();
  const org = { id: "00000000-0000-4000-8000-000000000001", name: "ThreadToGo", slug: "threadtogo", country: "US", timezone: "America/New_York", currency: "usd", role: "owner" as const };
  return (
    <>
      <Masthead sec="settings" art="blueprint" title={<>Settings</>} lede="Your business details, your team and your account." />
      <SubTabs label="Settings sections" tabs={[{ href: "/dev/settings", label: "Business & team" }, { href: "/dev/notifications", label: "Messages" }]} current="/dev/settings" />
      <div className="set-layout">
        <nav className="set-index" aria-label="On this page">
          <a href="#biz"><Building2 aria-hidden="true" />Business</a>
          <a href="#account"><UserRound aria-hidden="true" />Your account</a>
          <a href="#team"><Users aria-hidden="true" />Team</a>
          <a href="/dev/notifications"><MessageSquare aria-hidden="true" />Messages</a>
          <a href="#danger" className="danger"><Trash2 aria-hidden="true" />Delete business</a>
        </nav>
        <div className="set-main">
          <div className="grid2">
            <section className="panel" aria-labelledby="biz"><h2 id="biz">Business</h2><p className="muted" style={{ marginBottom: 14, fontSize: 14 }}>Owners and admins can change these.</p><BusinessForm org={org} disabled={false} /></section>
            <section className="panel" id="account" aria-labelledby="acct"><h2 id="acct">Your account</h2><p className="muted" style={{ marginBottom: 14, fontSize: 14 }}>Signed in as david.oladipupo@example.com. You are the owner here.</p>
              <AvatarField name="David Oladipupo" email="david.oladipupo@example.com" path={null} demo /><ProfileForm fullName="David Oladipupo" /></section>
          </div>
          <section className="panel" style={{ marginTop: 16 }} aria-labelledby="team">
            <h2 id="team">Team</h2><p className="muted" style={{ fontSize: 14, marginBottom: 12 }}>Owners manage everything. Admins manage the team and settings. Members work on forms and jobs.</p>
            <div className="tablewrap"><table className="list"><thead><tr><th>Person</th><th>Role</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
              <MemberRow orgId={org.id} userId="u1" name="David Oladipupo" email="david.oladipupo@example.com" role="owner" isMe myRole="owner" lastOwner />
              <MemberRow orgId={org.id} userId="u2" name="Finn Member" email="finn@example.com" role="member" isMe={false} myRole="owner" lastOwner={false} />
            </tbody></table></div>
            <div className="grid2" style={{ marginTop: 18 }}><div><p className="section-label" style={{ marginBottom: 10 }}>Invite someone</p><InviteForm orgId={org.id} /></div><div><p className="section-label" style={{ marginBottom: 10 }}>Open invitations</p><p className="muted" style={{ fontSize: 14 }}>No open invitations.</p></div></div>
          </section>
        </div>
      </div>
    </>
  );
}
