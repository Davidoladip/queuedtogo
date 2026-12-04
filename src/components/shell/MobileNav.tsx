"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { MoreHorizontal, X } from "lucide-react";
import { activeKey, ALL_ITEMS, PHONE_KEYS } from "./nav";
import { NavIcon } from "./NavIcon";

/** Phones: four sections on a bottom bar, the rest in a sheet under More. */
export function MobileNav({ orgSlug }: { orgSlug: string }) {
  const path = usePathname();
  const key = activeKey(path, orgSlug);
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => { sheet.current?.close(); }, [path]);
  const inMore = key !== null && !PHONE_KEYS.includes(key);
  return (
    <>
      <nav className="tabbar" aria-label="Sections">
        {PHONE_KEYS.map((k) => {
          const it = ALL_ITEMS.find((i) => i.key === k)!;
          return (
            <Link key={k} href={`/w/${orgSlug}${it.path}`} className="tabbar-link" aria-current={key === k ? "page" : undefined}>
              <NavIcon k={k} size={20} /><span>{k === "board" ? "Board" : it.label}</span>
            </Link>
          );
        })}
        <button type="button" className="tabbar-link" aria-haspopup="dialog" aria-current={inMore ? "page" : undefined} onClick={() => sheet.current?.showModal()}>
          <MoreHorizontal size={20} strokeWidth={1.75} aria-hidden="true" /><span>More</span>
        </button>
      </nav>
      <dialog ref={sheet} className="sheet" aria-label="All sections" onClick={(e) => { if (e.target === e.currentTarget) sheet.current?.close(); }}>
        <div className="sheet-head">
          <b>All sections</b>
          <button type="button" className="btn ghost icon" aria-label="Close" onClick={() => sheet.current?.close()}><X size={18} aria-hidden="true" /></button>
        </div>
        <div className="sheet-list">
          {ALL_ITEMS.map((it) => (
            <Link key={it.key} href={`/w/${orgSlug}${it.path}`} className="side-link" aria-current={key === it.key ? "page" : undefined}>
              <NavIcon k={it.key} /><span className="side-label">{it.label}</span>
            </Link>
          ))}
        </div>
      </dialog>
    </>
  );
}
