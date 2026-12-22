"use client";

import type { MouseEvent, ReactNode } from "react";
import { PRODUCT_SECTIONS } from "./product-sections";


/**
 * A link to a section on this page. It works as a plain #anchor without JavaScript; with it, the scroll is smooth
 * (instant when the visitor prefers reduced motion), the address shows the section, and focus moves to the section's
 * heading so keyboard and screen-reader users land where they asked to go. The sticky header is allowed for by the
 * sections' scroll-margin-top.
 */
export function JumpLink({ to, className, children, current }: { to: string; className?: string; children: ReactNode; current?: boolean }) {
  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = document.getElementById(to);
    if (!target) return;
    e.preventDefault();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", `#${to}`);
    const heading = target.querySelector<HTMLElement>("h2");
    if (heading) {
      if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
  };
  return <a href={`#${to}`} className={className} onClick={go} aria-current={current ? "true" : undefined}>{children}</a>;
}

/** The three products in a small row at the top of each product section, with the one you're in marked. */
export function ProductStrip({ current }: { current: string }) {
  return (
    <nav className="hpm-strip" aria-label="Products on this page">
      {PRODUCT_SECTIONS.map((p) => (
        <JumpLink key={p.id} to={p.id} current={p.id === current} className="hpm-chip">{p.name}</JumpLink>
      ))}
    </nav>
  );
}
