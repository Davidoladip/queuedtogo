import type { ReactNode } from "react";
import { Reveal } from "@/components/home/Reveal";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import "@/components/home/home.css";
import "./site.css";

/** Wraps every public marketing page: skip link, header, the page, footer. */
export function MarketingShell({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`hm ${className}`}>
      <Reveal />
      <a className="hm-skip" href="#main">Skip to content</a>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
    </div>
  );
}
