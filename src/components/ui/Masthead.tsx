import { Blueprint, QueueRibbons, Rings } from "@/components/art/Art";
import type { NavKey } from "@/components/shell/nav";

const ART = { ribbons: QueueRibbons, rings: Rings, blueprint: Blueprint } as const;

/**
 * A page's masthead: editorial serif title, a one-line lede, the page's actions, and the section's artwork.
 * `tone="dark"` makes it a command surface (Today, Event day). Children render inside, under the title (figures, lookups).
 */
export function Masthead({ sec, title, lede, actions, art = "ribbons", tone = "light", back, children }: {
  sec: NavKey; title: React.ReactNode; lede?: React.ReactNode; actions?: React.ReactNode; art?: keyof typeof ART | null;
  tone?: "light" | "dark"; back?: React.ReactNode; children?: React.ReactNode;
}) {
  const A = art ? ART[art] : null;
  return (
    <header className={`mast ${tone}`} data-sec={sec}>
      {A && <div className="mast-art"><A /></div>}
      <div className="mast-row">
        <div className="mast-tx">
          {back}
          <h1>{title}</h1>
          {lede && <p className="mast-lede">{lede}</p>}
        </div>
        {actions && <div className="mast-act">{actions}</div>}
      </div>
      {children && <div className="mast-body">{children}</div>}
    </header>
  );
}
