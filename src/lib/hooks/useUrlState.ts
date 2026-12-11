"use client";

import { useEffect } from "react";

/**
 * Mirror a page's current view (tab, selection, filters, search…) into its address, so refreshing the page
 * reopens the same view. The address is replaced, not pushed, so Back still leaves the page in one step.
 * Empty, null or default ("all") values are removed from the address; other query parameters are kept.
 */
export function useUrlState(values: Record<string, string | null | undefined>, defaults: Record<string, string> = {}) {
  const key = JSON.stringify(values);
  useEffect(() => {
    const url = new URL(window.location.href);
    for (const [k, v] of Object.entries(JSON.parse(key) as Record<string, string | null>)) {
      const t = (v ?? "").trim();
      if (t && t !== (defaults[k] ?? "")) url.searchParams.set(k, t);
      else url.searchParams.delete(k);
    }
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url.href);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
