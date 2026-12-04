import Link from "next/link";
import { LogOut, Plus, UserRound } from "lucide-react";
import { signOut } from "@/server/actions/auth";
import { initialsOf } from "@/lib/avatar";

export function UserMenu({ email, name, orgSlug, picture, showName }: { email: string; name: string | null; orgSlug?: string; /** Public URL of their profile picture. */ picture?: string | null; /** Show the name beside the picture (sidebar). */ showName?: boolean }) {
  const initials = initialsOf(name, email);
  const pic = (
    <span className={`avatar avatar-btn${picture ? " has-img" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny pre-sized image from our own storage */}
      {picture ? <img src={picture} alt="" width={72} height={72} decoding="async" draggable={false} /> : <span aria-hidden="true" className="ini" data-i={initials} />}
    </span>
  );
  return (
    <details className={`menu user-menu${showName ? " with-name" : ""}`}>
      <summary className="user-btn" title={email}>
        {pic}
        {showName ? <span className="user-who side-label"><b>{name || "Your account"}</b><small>{email}</small><span className="sr-only">, account menu</span></span> : <span className="sr-only">Account menu</span>}
      </summary>
      <div className="menu-pop">
        <div className="who"><b style={{ color: "var(--fg)" }}>{name || "Your account"}</b><br />{email}</div>
        {orgSlug && <Link href={`/w/${orgSlug}/settings#account`}><UserRound aria-hidden="true" />Account settings</Link>}
        <Link href="/onboarding"><Plus aria-hidden="true" />Create another business</Link>
        <hr />
        <form action={signOut}>
          <button type="submit" style={{ width: "100%" }}><LogOut aria-hidden="true" />Sign out</button>
        </form>
      </div>
    </details>
  );
}
