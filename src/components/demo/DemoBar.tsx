import Link from "next/link";

/** The strip above each demo: says it's a demo and links between the demos and home. */
export function DemoBar({ current, note }: { current: "sample" | "invitation" | "track" | "template"; note?: string }) {
  return (
    <div className="demo-bar" role="note">
      <p><b>Demo.</b> {note ?? "A sample form for a fictional brand. Fill it in as a guest would; nothing you type is saved or sent."}</p>
      <nav aria-label="Demos">
        <Link href="/demo">Holiday activation</Link>
        <Link href="/demo/sample/wedding">Wedding RSVP</Link>
        {current !== "invitation" && <Link href="/demo/invitation">Invitation</Link>}
        <Link href="/#samples">More samples</Link>
        <Link href="/" className="demo-home">QueuedToGo home</Link>
      </nav>
    </div>
  );
}
