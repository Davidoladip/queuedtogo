import { Logo } from "@/components/ui/Logo";
import { MobileNav } from "./MobileNav";
import { OrgSwitcher } from "./OrgSwitcher";
import { SideNav } from "./SideNav";
import { UserMenu } from "./UserMenu";

type User = { email: string; name: string | null; picture: string | null };

/** The signed-in workspace frame: sidebar on desktop, a slim top bar and bottom tabs on phones. */
export function AppShell({ orgSlug, orgs, user, collapsed, banner, children }: {
  orgSlug: string; orgs: { slug: string; name: string }[]; user: User; collapsed: boolean; banner?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div className={`app${collapsed ? " side-min" : ""}`}>
      <a href="#main" className="skip">Skip to content</a>
      <div className="side-rail">
      <aside className="side" aria-label="Workspace">
        <div className="side-top">
          <Logo href={`/w/${orgSlug}`} compact />
        </div>
        <OrgSwitcher current={orgSlug} orgs={orgs} />
        <SideNav orgSlug={orgSlug} collapsed={collapsed} />
        <div className="side-user">
          <UserMenu email={user.email} name={user.name} orgSlug={orgSlug} picture={user.picture} showName />
        </div>
      </aside>
      </div>
      <div className="app-main">
        <header className="mtop">
          <Logo href={`/w/${orgSlug}`} compact />
          <OrgSwitcher current={orgSlug} orgs={orgs} />
          <UserMenu email={user.email} name={user.name} orgSlug={orgSlug} picture={user.picture} />
        </header>
        {banner}
        <main id="main" className="page wrap">{children}</main>
      </div>
      <MobileNav orgSlug={orgSlug} />
    </div>
  );
}
