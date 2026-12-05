import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";
import { LEGAL } from "@/lib/legal";
import { PASSES, PLANS } from "@/lib/plans";
import "./auth.css";

export type PanelKind = "signin" | "signup" | "reset" | "invite" | "setup";

/**
 * The layout for pages outside the app (sign in, sign up, passwords, invitations, setup, errors).
 * With a panel: the dark, lit 3D panel (logo, headline, artwork) on one side and the form in a raised card on the other;
 * on phones the panel becomes a short band above the card. Without a panel the content sits in the middle of the page.
 */
export function AuthShell({ panel, children, wide }: { panel?: PanelKind; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`au${panel ? "" : " au-solo"}`}>
      {panel && <AuthPanel kind={panel} />}
      <div className="au-side">
        <header className="au-top"><Logo /></header>
        <main id="main" className={`au-main${wide ? " au-wide" : ""}`}><div className="au-card">{children}</div></main>
        <footer className="au-legal">
          <Link href="/terms-of-service">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Texting terms</Link>
          <a href={`mailto:${LEGAL.contactEmail}`}>Help: {LEGAL.contactEmail}</a>
        </footer>
      </div>
    </div>
  );
}

function Ticket({ n, what, stage }: { n: string; what: string; stage: "new" | "making" | "ready" }) {
  return (
    <div className={`au-tk au-tk-${stage}`}>
      <b>{n}</b>
      <span>{what}</span>
      <i>{stage === "new" ? "New" : stage === "making" ? "Making" : "Ready"}</i>
    </div>
  );
}

/**
 * The panel's artwork, in the homepage hero's language: chrome orbits in perspective around the glowing
 * QueuedToGo core, with glass cards floating on them. Each page shows the cards for where it leads.
 * CSS 3D and SVG only, rendered on the server; it holds still for reduced motion.
 */
function AuthOrbit({ kind }: { kind: PanelKind }) {
  const cards: Record<PanelKind, ReactNode[]> = {
    signin: [
      <Ticket key="a" n="QTG-1043" what="Tote bag, navy" stage="new" />,
      <Ticket key="b" n="QTG-1039" what="Cap × 2" stage="making" />,
      <Ticket key="c" n="QTG-1037" what="Hoodie, sage" stage="ready" />,
    ],
    signup: [
      <div key="a" className="au-gc"><b>Your form</b><span className="au-gc-in" /><span className="au-gc-in s" /><span className="au-gc-btn">Place order</span></div>,
      <div key="b" className="au-gc au-gc-qr"><span className="au-qr" /><b>Scan to order</b></div>,
      <div key="c" className="au-gc au-gc-msg"><b>Your order is ready</b><span>QTG-1043 · pick up at the table</span></div>,
    ],
    reset: [
      <div key="a" className="au-gc au-gc-key"><span className="au-key" /><b>Reset link</b><span>Works once, for 1 hour</span></div>,
    ],
    invite: [
      <Ticket key="a" n="QTG-1039" what="Cap × 2" stage="making" />,
      <div key="b" className="au-gc au-gc-team"><span className="au-av" /><span className="au-av b" /><span className="au-av c" /><b>Your team</b></div>,
    ],
    setup: [
      <div key="a" className="au-gc"><b>Your business</b><span className="au-gc-in" /><span className="au-gc-btn">Continue</span></div>,
    ],
  };
  return (
    <div className={`au-orbit au-orbit-${kind}`} aria-hidden="true">
      <div className="au-scene">
        <div className="au-glow" />
        <svg className="au-rings" viewBox="0 0 520 420" focusable="false">
          <defs>
            <linearGradient id="au-chrome" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFFFFF" /><stop offset=".3" stopColor="#9FB3A8" /><stop offset=".55" stopColor="#F4F7F5" />
              <stop offset=".8" stopColor="#6F8A7E" /><stop offset="1" stopColor="#E9EFEC" />
            </linearGradient>
            <linearGradient id="au-beam" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#3FE29A" stopOpacity="0" /><stop offset=".5" stopColor="#3FE29A" /><stop offset="1" stopColor="#F2C94C" stopOpacity=".2" />
            </linearGradient>
          </defs>
          <ellipse cx="260" cy="210" rx="232" ry="84" className="au-ring" transform="rotate(-12 260 210)" />
          <ellipse cx="260" cy="210" rx="160" ry="182" className="au-ring au-ring-2" transform="rotate(62 260 210)" />
          <ellipse cx="260" cy="210" rx="132" ry="46" className="au-ring au-ring-3" transform="rotate(16 260 210)" />
          <path d="M40 250 C 140 240, 200 220, 260 210 S 400 170, 490 150" className="au-beam" />
        </svg>
        <div className="au-core"><svg viewBox="0 0 64 40"><path d="M4 20 H40" /><path d="M32 8 L46 20 L32 32" /><circle cx="52" cy="20" r="6" /></svg></div>
        <div className="au-cards">{cards[kind].map((c, i) => <div key={i} className={`au-fl au-fl-${i + 1}`}>{c}</div>)}</div>
        <i className="au-orb a" /><i className="au-orb b" /><i className="au-orb c" />
      </div>
    </div>
  );
}

function AuthPanel({ kind }: { kind: PanelKind }) {
  return (
    <aside className="au-panel" aria-label="About QueuedToGo">
      <div className="au-plogo"><Logo /></div>
      <AuthOrbit kind={kind} />
      <div className="au-copy">
        {kind === "signin" && (
          <>
            <h2>Welcome back. <em>Everything&apos;s in motion.</em></h2>
            <p>Your board is where you left it: every order, who&apos;s on it, and what&apos;s due first.</p>
          </>
        )}
        {kind === "signup" && (
          <>
            <h2>Set up your first event <em>tonight.</em></h2>
            <ol className="au-steps">
              <li><b>Make your form.</b> Orders, tickets or RSVPs, with your artwork, colours and fonts.</li>
              <li><b>Share the link or QR code.</b> Guests open it on their phone, no app needed.</li>
              <li><b>Work from your board.</b> Guests hear from you the moment their order is ready.</li>
            </ol>
            <p className="au-note">Building and testing your forms is free, no card needed. To publish, plans start at ${PLANS.starter.price} a month, or pay once from ${PASSES["100"].price} with an event pass.</p>
          </>
        )}
        {kind === "reset" && (
          <>
            <h2>Locked out? <em>It happens.</em></h2>
            <p>We&apos;ll email you a link to choose a new password. Your forms and orders stay exactly as they are.</p>
          </>
        )}
        {kind === "invite" && (
          <>
            <h2>Your team, <em>one board.</em></h2>
            <p>Everyone sees the same orders as they move along. Owners and admins manage settings; members work on orders.</p>
          </>
        )}
        {kind === "setup" && (
          <>
            <h2>Almost <em>there.</em></h2>
            <ol className="au-steps">
              <li className="au-now"><b>Name your business.</b> This is what customers see on your forms and texts.</li>
              <li><b>Make your first form.</b> Start from a look and change anything.</li>
              <li><b>Share the link or QR code.</b> Orders start landing on your board.</li>
            </ol>
          </>
        )}
      </div>
    </aside>
  );
}
