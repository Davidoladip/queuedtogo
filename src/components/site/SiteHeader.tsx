"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Logo } from "@/components/ui/Logo";
import { ABOUT, DEMOS_LINK, LOGIN, PRICING_LINK, PRODUCTS, RESOURCES, SIGNUP, SOLUTIONS, TEMPLATES_LINK, type NavLink } from "@/lib/site-nav";
import { NavIcon } from "./NavIcon";

type Menu = { id: string; label: string; items: NavLink[]; cols?: 2; foot?: NavLink };
const MENUS: Record<string, Menu> = {
  products: { id: "products", label: "Products", items: PRODUCTS, foot: { href: DEMOS_LINK.href, label: "Explore live demos" } },
  solutions: { id: "solutions", label: "Solutions", items: SOLUTIONS, cols: 2 },
  resources: { id: "resources", label: "Resources", items: RESOURCES, foot: { href: TEMPLATES_LINK.href, label: "Browse templates" } },
  about: { id: "about", label: "About", items: ABOUT },
};
/** The order the top bar reads in: menus and plain links, as in the brief. */
const BAR: (Menu | NavLink)[] = [MENUS.products, MENUS.solutions, TEMPLATES_LINK, DEMOS_LINK, PRICING_LINK, MENUS.resources, MENUS.about];
const isMenu = (x: Menu | NavLink): x is Menu => "items" in x;

const Chevron = () => <svg className="sn-chev" aria-hidden="true" viewBox="0 0 12 12" width="12" height="12"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** The public website's header: dropdown menus on desktop (click, hover or keyboard), a full-screen sheet on phones. */
export function SiteHeader() {
  const path = usePathname() ?? "/";
  const [open, setOpen] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [sheetTop, setSheetTop] = useState(64);
  const head = useRef<HTMLElement>(null);
  const bar = useRef<HTMLElement>(null);
  const hoverTimer = useRef<number | undefined>(undefined);

  // A new page closes every menu (reset while rendering, React's pattern for "state that follows a prop").
  const [seenPath, setSeenPath] = useState(path);
  if (seenPath !== path) { setSeenPath(path); setOpen(null); setSheet(false); }

  useEffect(() => {
    const onDown = (e: PointerEvent) => { if (bar.current && !bar.current.contains(e.target as Node)) setOpen(null); };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (open) { (document.getElementById(`sn-btn-${open}`) as HTMLButtonElement | null)?.focus(); setOpen(null); }
      if (sheet) { setSheet(false); document.getElementById("sn-burger")?.focus(); }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open, sheet]);

  useEffect(() => { document.documentElement.classList.toggle("sn-locked", sheet); }, [sheet]);

  const links = (id: string) => Array.from(document.querySelectorAll<HTMLAnchorElement>(`#sn-panel-${id} a`));
  const onButtonKey = (id: string) => (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(id); requestAnimationFrame(() => links(id)[0]?.focus()); }
  };
  const onPanelKey = (id: string) => (e: KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const all = links(id);
    const i = all.indexOf(document.activeElement as HTMLAnchorElement);
    all[(i + (e.key === "ArrowDown" ? 1 : all.length - 1)) % all.length]?.focus();
  };
  // Hovering opens a menu with a mouse; a short delay stops it flickering as the pointer crosses the gap.
  const hover = (id: string | null) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setOpen(id), id ? 60 : 160);
  };
  const current = (href: string) => (path === href || (href !== "/" && path.startsWith(href + "/")) ? "page" : undefined);
  const inSection = (m: Menu) => m.items.some((i) => current(i.href));

  return (
    <>
    <header className="hn sn" ref={head}>
      <div className="hm-in hn-in">
        <Logo />
        <nav aria-label="Main" className="sn-nav" ref={bar}>
          <ul className="sn-bar">
            {BAR.map((x) => isMenu(x) ? (
              <li key={x.id} className="sn-item" onPointerEnter={hover(x.id)} onPointerLeave={hover(null)}
                onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen((o) => (o === x.id ? null : o)); }}>
                <button type="button" id={`sn-btn-${x.id}`} className={`sn-top${inSection(x) ? " on" : ""}`} aria-expanded={open === x.id} aria-controls={`sn-panel-${x.id}`}
                  onClick={() => setOpen((o) => (o === x.id ? null : x.id))} onKeyDown={onButtonKey(x.id)}>
                  {x.label}<Chevron />
                </button>
                <div id={`sn-panel-${x.id}`} className={`sn-panel${x.cols ? " two" : ""}`} hidden={open !== x.id} onKeyDown={onPanelKey(x.id)}>
                  <ul>
                    {x.items.map((i) => (
                      <li key={i.href}>
                        <Link href={i.href} className="sn-link" aria-current={current(i.href)}>
                          {i.icon && <span className="sn-ic"><NavIcon kind={i.icon} /></span>}
                          <span><b>{i.label}</b>{i.desc && <small>{i.desc}</small>}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {x.foot && <Link href={x.foot.href} className="sn-foot">{x.foot.label} →</Link>}
                </div>
              </li>
            ) : (
              <li key={x.href} className="sn-item"><Link href={x.href} className="sn-top" aria-current={current(x.href)}>{x.label}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="hn-act">
          <Link href={LOGIN} className="hn-link">Log In</Link>
          <Link href={SIGNUP} className="hb hb-primary hb-sm">Get Started Free</Link>
        </div>
        <button type="button" id="sn-burger" className="sn-burger" aria-expanded={sheet} aria-controls="sn-sheet" aria-label={sheet ? "Close menu" : "Open menu"} onClick={() => { setSheetTop(Math.round(head.current?.getBoundingClientRect().bottom ?? 64)); setSheet((s) => !s); }}>
          <span /><span /><span />
        </button>
      </div>
    </header>
    {/* Outside the header: its frosted-glass blur would otherwise become the containing block and squash this fixed sheet. */}
    <div id="sn-sheet" className="sn-sheet" hidden={!sheet} style={{ top: sheetTop }}>
        <nav aria-label="Main (mobile)" className="hm-in">
          {BAR.map((x) => isMenu(x) ? (
            <details key={x.id} className="sn-group" open={inSection(x)}>
              <summary>{x.label}<Chevron /></summary>
              <ul>{x.items.map((i) => <li key={i.href}><Link href={i.href} aria-current={current(i.href)}>{i.icon && <NavIcon kind={i.icon} size={20} />}{i.label}</Link></li>)}</ul>
            </details>
          ) : (
            <Link key={x.href} href={x.href} className="sn-plain" aria-current={current(x.href)}>{x.label}</Link>
          ))}
          <div className="sn-sheet-act">
            <Link href={SIGNUP} className="hb hb-primary hb-block">Get Started Free</Link>
            <Link href={LOGIN} className="hb hb-glass hb-block">Log In</Link>
          </div>
        </nav>
    </div>
    </>
  );
}
