import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { LEGAL } from "@/lib/legal";
import { FOOTER } from "@/lib/site-nav";

/** The public website's footer: brand, five link columns and the legal line. */
export function SiteFooter() {
  return (
    <footer className="hft">
      <div className="hm-in hft-in">
        <div className="hft-brand">
          <Logo />
          <p>QueuedToGo brings event experiences, ordering and operations together in one intelligent platform.</p>
          <p className="hft-made">Made by {LEGAL.operator} in {LEGAL.address}.<br /><a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a></p>
        </div>
        {FOOTER.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h3>{col.title}</h3>
            {col.links.map((l) => <Link key={l.href + l.label} href={l.href}>{l.label}</Link>)}
          </nav>
        ))}
      </div>
      <div className="hm-in hft-base"><span>© {new Date().getFullYear()} {LEGAL.operator}</span></div>
    </footer>
  );
}
