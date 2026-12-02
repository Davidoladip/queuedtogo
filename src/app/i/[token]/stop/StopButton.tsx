"use client";

import { useState, useTransition } from "react";
import { stopInvitationEmails } from "@/server/actions/invitations";

export function StopButton({ token, done: initial }: { token: string; done: boolean }) {
  const [done, setDone] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (done) return <p className="notice success" role="status">Done. You won&apos;t get more emails about this event.</p>;
  return (
    <>
      {error && <p className="notice error" role="alert">{error}</p>}
      <button type="button" className="btn primary" disabled={pending}
        onClick={() => start(async () => { const r = await stopInvitationEmails(token); if (r.ok) setDone(true); else setError(r.error); })}>
        {pending ? "Saving…" : "Stop emails about this event"}
      </button>
    </>
  );
}
