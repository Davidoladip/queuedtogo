import Image from "next/image";
import Link from "next/link";

/** QueuedToGo logo: the name, followed by the green arrow with the Q. */
export function Logo({ href = "/", compact }: { href?: string; /** Smaller, for the app sidebar and phone bar. */ compact?: boolean }) {
  return (
    <Link href={href} className={`brand${compact ? " compact" : ""}`} aria-label="QueuedToGo home">
      <span className="brand-name">Queued<span>ToGo</span></span>
      <Image className="brand-mark" src="/brand/queuedtogo-mark.png" alt="" width={81} height={32} priority unoptimized />
    </Link>
  );
}
