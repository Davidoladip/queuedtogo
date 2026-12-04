import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/** "‹ Production board": the way back up, above a page title. */
export function BackLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={`backlink${className ? " " + className : ""}`}>
      <ChevronLeft aria-hidden="true" />{children}
    </Link>
  );
}
