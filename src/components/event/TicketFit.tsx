"use client";

import { useEffect } from "react";

/** Smallest text scale before a ticket is left to clip; below this it stops being readable on a label. */
const MIN_FIT = 0.5;

/** Shrinks each 4×6 ticket's text (the --fit scale) until its content fits on its one label. */
export function fitTickets(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>(".qe-ticket").forEach((t) => {
    let s = 1;
    t.style.setProperty("--fit", "1");
    while (t.scrollHeight > t.clientHeight + 1 && s > MIN_FIT) {
      s = Math.round((s - 0.04) * 100) / 100;
      t.style.setProperty("--fit", String(s));
    }
  });
}

/**
 * Fits the tickets on load and again just before printing. With `auto` (the quick-print window), opens the
 * print dialog once the page is ready, tells the page that opened it, and closes itself after printing.
 */
export function TicketFit({ auto }: { auto?: boolean }) {
  useEffect(() => {
    let done = false;
    const opener = window.opener as Window | null;
    const tell = (type: string) => { try { opener?.postMessage({ type }, window.location.origin); } catch { /* opener gone */ } };
    const before = () => fitTickets();
    const after = () => {
      if (done || !auto) return;
      done = true;
      tell("qtg-print-done");
      // Only a window a script opened may close itself; a tab opened by hand stays open.
      if (opener) window.setTimeout(() => window.close(), 300);
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    (document.fonts?.ready ?? Promise.resolve()).then(() => {
      fitTickets();
      if (!auto) return;
      tell("qtg-print-ready");
      // A beat after load before print(): some browsers ignore it while the window is still opening.
      window.setTimeout(() => { window.focus(); window.print(); }, 150);
    });
    return () => { window.removeEventListener("beforeprint", before); window.removeEventListener("afterprint", after); };
  }, [auto]);
  return null;
}
