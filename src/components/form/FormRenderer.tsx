"use client";
/* eslint-disable @next/next/no-img-element -- artwork sizing is controlled by the form design CSS, not next/image */
import { MockupPreview } from "./MockupPreview";
import { holidayLinerUrl } from "@/lib/design/holiday-art";
import { ICONS, ICON_SIZES, type IconKey } from "@/lib/design/icons";
import { legalReady } from "@/lib/legal";
import "./form.css";

import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent, type MouseEvent, type ReactNode } from "react";
import {
  CHANNELS,
  IMG_DEFAULT,
  LOCKABLE,
  designCss,
  merge,
  pagesOf,
  safeUrl,
  srcOf,
  themeArtClass, themeArtVars, themeVars,
  usedFontKeys,
  computed,
  fontStack,
  initialsOf,
  texUrl,
  type EnvelopeSettings,
  type FormField,
  type FormModel, charLimits } from "@/lib/design/engine";
import { googleFontsUrls } from "@/lib/design/fonts";
import { lum } from "@/lib/design/color";
import { DEFAULT_THANKS, fillMessage, type ArtSettings, type SwatchSettings } from "@/lib/design/media";
import { formIsPaid, maxPerOrder, money, optionPrice, quoteForm, refundText, salesEnded, shownPrice, unitFee, type Quote } from "@/lib/pricing";
import { DEFAULT_RSVP_THANKS, RSVP_KEYS, guestsText, rsvpHeadline, whenText, type RsvpStatus } from "@/lib/rsvp";

type Mode = "edit" | "live";

/** Edit mode: show an interactive state (hover, focus, error…) on one element or on every element of a kind. */
export type ForcedState = { state: string; sid?: string | null; kind?: string | null };

type Props = {
  form: FormModel;
  assetBase: string;
  mode: Mode;
  businessName: string;
  /** Edit mode: the selected element id, highlighted in the preview. */
  selected?: string | null;
  /** Edit mode: called with the element id (data-sid) that was clicked. */
  onSelect?: (sid: string) => void;
  forced?: ForcedState | null;
  /** Edit mode: an image was chosen or dropped to insert before field `index`. */
  onInsertArtwork?: (index: number, file: File) => void;
  /** Edit mode: an artwork block was resized with its drag handle (new width in px). */
  onResizeArt?: (sid: string, widthPx: number) => void;
  /** Edit mode: show the thank-you screen customers see after submitting. */
  showThanks?: boolean;
  /** Live mode: shown instead of the form, e.g. when it is closed. */
  closedMessage?: string | null;
  /** Live mode: the published version (sent back so answers match the form the customer saw). */
  version?: number;
  /** Edit mode, RSVP forms: which reply the thank-you preview shows. */
  previewRsvp?: { status: RsvpStatus; waitlisted: boolean };
  /** RSVP forms: false hides the texting checkbox (texts for RSVPs aren't available yet). */
  rsvpTexts?: boolean;
  /** Edit mode: show the cover page in the preview. */
  showCover?: boolean;
  /** Edit mode: show the sealed envelope in the preview. */
  showEnvelope?: boolean;
  /** Edit mode: change this number to play the cover's opening in the preview. */
  openSignal?: number;
  /** Edit mode: called when the opening starts, so the preview can switch to the form underneath. */
  onOpenPlayed?: () => void;
  /** Live mode: sends the order. Without it, the form explains that ordering isn't switched on. */
  onSubmitOrder?: (fd: FormData) => Promise<OrderResult>;
  /** Paid forms: the business's platform fee rate, for the fee line in the running total. */
  feeRate?: number;
  /** Paid forms: tickets left per limited ticket type (by type id). */
  ticketsLeft?: Record<string, number> | null;
  /** A personal invitation: a greeting for the guest, and answers filled in for them (by field id). */
  invitee?: { greeting: string; prefill: Record<string, string> } | null;
};

/** What a guest sees after replying to an RSVP form. */
export type RsvpDone = { status: RsvpStatus; waitlisted: boolean; party: number; name: string | null; manageUrl: string | null; googleUrl: string | null; icsUrl: string | null };
export type OrderResult =
  | { ok: true; number: number; trackingUrl: string; rsvp?: undefined; redirect?: undefined }
  | { ok: true; redirect: string; rsvp?: undefined }
  | { ok: true; rsvp: RsvpDone; redirect?: undefined }
  | { ok: false; message: string; errors?: Record<string, string> };
type Done = { number: number; trackingUrl: string } | { rsvp: RsvpDone };

/** A fresh key per order attempt, so a double click or retry never creates two orders. */
const newClientKey = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().replace(/-/g, "") : `${Date.now()}${Math.random().toString(36).slice(2)}`.padEnd(20, "0"));

const fmtDay = (iso: string | null) =>
  iso ? new Date(iso + "T12:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) : "";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** US numbers (10 digits, optional +1) or any international E.164 number. */
const PHONE = (v: string) => {
  const d = v.replace(/[\s().-]/g, "");
  return /^\+?1?\d{10}$/.test(d) || /^\+[1-9]\d{7,14}$/.test(d);
};
const isLocked = (f: FormField) => LOCKABLE.has(f.type) && f.config.locked === true;

export function FormRenderer({ form, assetBase, mode, businessName, selected, onSelect, forced, onInsertArtwork, onResizeArt, showThanks, closedMessage, version, onSubmitOrder, previewRsvp, rsvpTexts, showCover, showEnvelope, openSignal, onOpenPlayed, feeRate = 0, ticketsLeft, invitee }: Props) {
  const E = mode === "edit";
  const paid = formIsPaid(form);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [leaving, setLeaving] = useState(false);
  const isRsvp = form.settings.mode === "rsvp";
  const t = form.design.theme;
  const art = srcOf(form.design.art, assetBase);
  const L = t.layout;
  const css = useMemo(() => designCss(form, assetBase), [form, assetBase]);
  // Only the fonts this form uses are loaded (a stylesheet link next to the form).
  const fontLinks = useMemo(() => googleFontsUrls(usedFontKeys(form)), [form]);
  const pages = useMemo(() => pagesOf(form), [form]);
  const multi = pages.length > 1;
  const [page, setPage] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [ready, setReady] = useState<boolean[]>([]);
  const [drop, setDrop] = useState<{ idx: number; after: boolean } | null>(null);
  const [sending, setSending] = useState(false);
  // Animated background: on when the design has one; anyone can pause it (and reduced motion stops it in CSS).
  const fxOn = !!form.design.fx && form.design.fx.kind !== "none";
  const [fxPaused, setFxPaused] = useState(false);
  const sceneOn = !!form.design.scene && form.design.scene !== "none";
  const [done, setDone] = useState<Done | null>(null);
  const [clientKey, setClientKey] = useState(newClientKey);
  const [formKey, setFormKey] = useState(0);
  // Cover page: shown first (live mode) until the visitor presses its button.
  const cover = form.settings.cover;
  const [opened, setOpened] = useState(false);
  const titleRef = useRef<HTMLDivElement>(null);
  // Envelope: sealed → opening (flap lifts, card slides out, envelope falls away) → the cover card.
  const env = cover.envelope;
  const [envStage, setEnvStage] = useState<"sealed" | "opening" | "open">("sealed");
  // Edit mode: "Play the opening" walks through the screens on its own, ignoring the preview switch.
  const [play, setPlay] = useState<null | "env" | "cover">(null);
  const envShown = cover.on && env.on && (E ? play === "env" || (!play && !!showEnvelope) : envStage !== "open" && !closedMessage);
  const coverShown = !envShown && cover.on && (E ? play === "cover" || (!play && !!showCover) : !opened && !closedMessage);
  const ENV_MS = 3200;
  function openEnvelope(then?: () => void) {
    if (reduceMotion()) { setEnvStage("open"); then?.(); return; }
    setEnvStage("opening");
    window.setTimeout(() => { setEnvStage("open"); then?.(); }, ENV_MS);
  }
  const cardRef = useRef<HTMLDivElement>(null);
  // "Unveil": for a moment, two halves of the cover sit over the form and part down the middle.
  const [doors, setDoors] = useState<number | null>(null);
  const reduceMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  function playUnveil() {
    if (cover.effect !== "unveil" || reduceMotion()) return;
    setDoors(cardRef.current?.offsetHeight ?? 0);
    window.setTimeout(() => setDoors(null), 1300);
  }
  function openForm() {
    playUnveil();
    setOpened(true);
    window.scrollTo?.({ top: 0, behavior: "smooth" });
    // Move keyboard and screen-reader focus to the form that just opened.
    requestAnimationFrame(() => titleRef.current?.focus());
  }
  const lastSignal = useRef(openSignal ?? 0);
  useEffect(() => {
    if (!E || !openSignal || openSignal === lastSignal.current) return;
    lastSignal.current = openSignal;
    if (cover.on && env.on && !reduceMotion()) {
      // Envelope → card (a moment to read it) → the form.
      window.setTimeout(() => {
        setPlay("env"); setEnvStage("opening");
        window.setTimeout(() => {
          setPlay("cover"); setEnvStage("sealed");
          window.setTimeout(() => { playUnveil(); setPlay(null); onOpenPlayed?.(); }, 1600);
        }, ENV_MS);
      }, 0);
      return;
    }
    playUnveil();
    onOpenPlayed?.();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only replay when the builder asks
  }, [openSignal]);
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const insertAt = useRef(0);
  const shownPage = Math.min(page, pages.length - 1);
  const gate = !E && form.design.adv.disableUntilValid;

  const selectCss = E && selected && /^[A-Za-z0-9_-]{1,64}$/.test(selected)
    ? `.qf-wrap[data-qf="${form.id}"] [data-sid="${selected}"]{outline:2px solid #036A3E;outline-offset:3px;border-radius:6px}`
    : "";

  /** Class for a forced state preview (edit mode only). */
  const fs = (sid: string, kind: string) =>
    E && forced && ((forced.sid && forced.sid === sid) || (forced.kind && forced.kind === kind)) ? ` fs-${forced.state}` : "";

  function onEditClick(e: MouseEvent) {
    if (!E) return;
    const target = e.target as HTMLElement;
    const ins = target.closest<HTMLElement>("[data-ins]");
    if (ins) {
      e.preventDefault();
      insertAt.current = Number(ins.dataset.ins);
      fileRef.current?.click();
      return;
    }
    e.preventDefault();
    const el = target.closest("[data-sid]");
    if (el && onSelect) onSelect(el.getAttribute("data-sid")!);
  }

  function dropTarget(e: DragEvent) {
    const blk = (e.target as HTMLElement).closest<HTMLElement>("[data-idx]");
    if (!blk) return { idx: form.fields.findIndex((f) => f.type === "submit"), after: false };
    const r = blk.getBoundingClientRect();
    return { idx: Number(blk.dataset.idx), after: e.clientY > r.top + r.height / 2 };
  }

  /** Missing required answers on a page (formats aren't checked until Next/Submit). */
  function missing(i: number, fd: FormData) {
    return pages[i].blocks.some(({ f }) => {
      if (colourMissing(f, fd)) return true;
      if (!f.required || isLocked(f)) return false;
      const values = fd.getAll(f.id).map((v) => (typeof v === "string" ? v.trim() : v.size ? "file" : ""));
      return f.type === "sizes" || f.type === "tickets" ? !values.some((v) => Number(v) > 0) : !values.some(Boolean);
    });
  }
  function recheck() {
    // The running total, priced the same way the server prices the order (the server's figure is what's charged).
    if (paid && formRef.current) setQuote(quoteForm(form, new FormData(formRef.current), feeRate));
    if (!gate || !formRef.current) return;
    const fd = new FormData(formRef.current);
    setReady(pages.map((_, i) => !missing(i, fd)));
  }

  function validatePage(i: number): boolean {
    const fd = new FormData(formRef.current!);
    const errs: Record<string, string> = {};
    for (const { f } of pages[i].blocks) {
      const colour = colourMissing(f, fd);
      if (colour) { errs[f.id] = colour; continue; }
      if (f.type === "submit" || isLocked(f) || (!f.required && !["email", "phone"].includes(f.type))) continue;
      const values = fd.getAll(f.id).map((v) => (typeof v === "string" ? v.trim() : v.size ? "file" : ""));
      const filled = f.type === "sizes" || f.type === "tickets" ? values.some((v) => Number(v) > 0) : values.some(Boolean);
      if (f.required && !filled) { errs[f.id] = f.type === "sizes" ? "Enter a quantity for at least one size." : f.type === "tickets" ? "Choose at least one ticket." : "This is required."; continue; }
      const v = String(values[0] ?? "");
      if (f.type === "email" && v && !EMAIL.test(v)) errs[f.id] = "Enter a valid email address.";
      if (f.type === "phone" && v && !PHONE(v)) errs[f.id] = "Enter a valid mobile number, like (555) 123-4567.";
    }
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    return !first;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (E || sending) return;
    if (!validatePage(shownPage)) return;
    if (!onSubmitOrder) { setNotice(isRsvp ? "RSVPs aren't switched on for this form yet. Please check back soon." : "Online ordering isn't switched on for this form yet. Please check back soon."); return; }
    setSending(true);
    setNotice(null);
    try {
      const res = await onSubmitOrder(new FormData(formRef.current!));
      if (res.ok && "redirect" in res && res.redirect) {
        // On to Stripe's or Square's secure payment page (the tickets are held meanwhile).
        setLeaving(true);
        if (/^https:\/\//.test(res.redirect) || res.redirect.startsWith("/")) window.location.assign(res.redirect);
        return;
      }
      if (res.ok && "number" in res) { setDone({ number: res.number, trackingUrl: res.trackingUrl }); window.scrollTo?.({ top: 0, behavior: "smooth" }); return; }
      if (res.ok && res.rsvp) { setDone({ rsvp: res.rsvp }); window.scrollTo?.({ top: 0, behavior: "smooth" }); return; }
      if (res.ok) return;
      setNotice(res.message);
      if (res.errors && Object.keys(res.errors).length) {
        setErrors(res.errors);
        // Go back to the first page with a problem.
        const first = Object.keys(res.errors)[0];
        const p = pages.findIndex((pg) => pg.blocks.some(({ f }) => f.id === first));
        if (p >= 0) setPage(p);
      }
    } catch {
      setNotice(`We couldn't reach the ${isRsvp ? "RSVP" : "order"} system. Check your connection and try again. Your answers are still here.`);
    } finally {
      setSending(false);
    }
  }
  function another() {
    setDone(null); setErrors({}); setNotice(null); setPage(0); setReady([]); setQuote(null);
    setClientKey(newClientKey());
    setFormKey((k) => k + 1);
  }

  function nav(dir: 1 | -1) {
    if (E) return;
    if (dir === 1 && !validatePage(shownPage)) return;
    setPage(Math.max(0, Math.min(pages.length - 1, shownPage + dir)));
    setNotice(null);
  }

  const prevLabel = (i: number) => pages[i - 1]?.pb?.f.config.prev || "Back";
  // With "disable until valid", Next/Submit stay disabled while a required answer on the page is missing.
  const blocked = (i: number) => gate && !(ready[i] ?? !pages[i].blocks.some(({ f }) => f.required && !isLocked(f)));
  const ti = E ? -1 : undefined;
  const ins = (idx: number, after?: boolean) =>
    E && onInsertArtwork ? <button type="button" className={`qf-ins${after ? " after" : ""}`} data-ins={idx} tabIndex={-1}>+ Artwork</button> : null;
  const blk = (idx: number, content: ReactNode, last: boolean, key: string) => (
    <div key={key} className={`qf-blk${drop?.idx === idx ? (drop.after ? " drop-after" : " drop-before") : ""}`} data-idx={idx}>
      {ins(idx)}{content}{last && ins(idx + 1, true)}
    </div>
  );

  const prevBtn = (i: number) => (
    <button type="button" className={`qf-btn qf-prev${fs("__prev", "button")}`} data-sid="__prev" data-kind="button" onClick={() => nav(-1)} tabIndex={ti}>{prevLabel(i)}</button>
  );

  const artProps = { assetBase, editing: E, selected: selected ?? null, onResize: onResizeArt, form };
  const ha = form.design.headArt;
  const hasArt = Boolean(ha && srcOf(ha.src, assetBase));
  const artAsTitle = hasArt && ha!.pos === "title";
  const headText = (
    <div className="qf-head-t" ref={titleRef} tabIndex={-1}>
      {(form.eventDate || form.venue) && (
        <div className="qf-eyebrow">{fmtDay(form.eventDate)}{form.eventDate && form.venue ? " · " : ""}{form.venue}</div>
      )}
      {artAsTitle ? (
        <>
          {/* The artwork stands in for the title; the title text stays for screen readers and search. */}
          <h2 className="qf-title qf-vh">{form.title}</h2>
          <ArtBlock sid="__hart" a={ha!} alt="" {...artProps} />
        </>
      ) : (
        <h2 className={`qf-title${fs("__title", "heading")}`} data-sid="__title" data-kind="heading">{form.title}</h2>
      )}
      {invitee?.greeting && <p className="qf-greet">{invitee.greeting}</p>}
      {form.intro && <p className={`qf-intro${fs("__intro", "text")}`} data-sid="__intro" data-kind="text">{form.intro}</p>}
    </div>
  );
  const head = hasArt && !artAsTitle
    ? <div className={`qf-head qf-head-${ha!.pos}`}><ArtBlock sid="__hart" a={ha!} alt={ha!.alt || `${form.title} artwork`} {...artProps} />{headText}</div>
    : <div className="qf-head">{headText}</div>;
  // RSVP forms ask for texting permission only when they offer texts (and texts are available on QueuedToGo).
  const askConsent = isRsvp ? form.settings.rsvp.texts && rsvpTexts !== false : form.settings.notify.consent;
  const consentText = isRsvp
    ? fillMessage(form.settings.rsvp.consentText, { business: businessName })
    : fillMessage(form.settings.notify.consentText, { channel: CHANNELS[form.settings.notify.channel], business: businessName });
  const ca = form.design.coverArt;
  const caSrc = Boolean(ca && srcOf(ca.src, assetBase));
  const coverVars = { business: businessName, form_title: form.title, date: fmtDay(form.eventDate) };
  const coverArtEl = caSrc ? <ArtBlock sid="__cart" a={ca!} alt={ca!.alt || (ca!.pos === "title" ? cover.heading : `${form.title} invitation`)} {...artProps} /> : null;
  const coverWords = (
    <div className="qf-cover-t">
      {(form.eventDate || form.venue) && <div className="qf-eyebrow">{fmtDay(form.eventDate)}{form.eventDate && form.venue ? " · " : ""}{form.venue}</div>}
      {caSrc && ca!.pos === "title"
        ? <h2 className="qf-title qf-vh">{fillMessage(cover.heading, coverVars)}</h2>
        : <h2 className={`qf-title${fs("__ctitle", "heading")}`} data-sid="__ctitle" data-kind="heading">{fillMessage(cover.heading, coverVars)}</h2>}
      {invitee?.greeting && <p className="qf-greet">{invitee.greeting}</p>}
      {cover.text.trim() && <p className={`qf-intro qf-cover-p${fs("__ctext", "text")}`} data-sid="__ctext" data-kind="text">{fillMessage(cover.text, coverVars)}</p>}
      <div className="qf-nav qf-cover-act">
        <button type="button" className={`qf-btn qf-cover-btn${fs("__cbtn", "button")}`} data-sid="__cbtn" data-kind="button" onClick={E ? undefined : openForm} tabIndex={E ? -1 : undefined}>{cover.button}</button>
      </div>
    </div>
  );
  const coverInner = (
    <>
      {cover.sparkle && <Sparkles />}
      {caSrc && (ca!.pos === "left" || ca!.pos === "right")
        ? <div className={`qf-media qf-media-${ca!.pos}`}>{coverArtEl}<div className="qf-media-t">{coverWords}</div></div>
        : caSrc && ca!.pos === "below" ? <>{coverWords}{coverArtEl}</>
          : <>{coverArtEl}{coverWords}</>}
    </>
  );
  const coverCls = `qf-cover${caSrc ? ` qf-cover-${ca!.pos}` : ""}${cover.frame !== "none" ? ` qf-cover-frame qf-cover-frame-${cover.frame}` : ""}${cover.foil ? " qf-cover-foil" : ""}`;
  const coverPage = <section className={coverCls} aria-label={fillMessage(cover.heading, coverVars)}>{coverInner}</section>;
  const envSeal = env.seal === "emblem" && caSrc ? <img src={srcOf(ca!.src, assetBase)!} alt="" />
    : env.seal === "plain" ? null : <span>{env.initials || initialsOf(form.title)}</span>;
  const envSealText = env.seal === "emblem" && caSrc ? "" : env.seal === "plain" ? "" : env.initials || initialsOf(form.title);
  const envFrontFont = fontStack(String(computed(form, { sid: "__ctitle", kind: "heading", name: "", title: true, cover: true }).font), form);
  const envelope = envShown && (
    <Envelope label={fillMessage(cover.heading, coverVars)} stage={E && play !== "env" ? "sealed" : envStage} env={env} seal={envSeal} sealText={envSealText} frontFont={envFrontFont} editing={E}
      onOpen={() => openEnvelope(() => requestAnimationFrame(() => document.querySelector<HTMLElement>(`.qf-wrap[data-qf="${form.id}"] .qf-cover-btn`)?.focus()))}>
      <div className="qf-env-card">{coverPage}</div>
    </Envelope>
  );
  const doorsEl = doors != null && (
    <div className="qf-doors" style={{ height: doors }} aria-hidden="true" inert>
      <div className="qf-cover-door l"><div className={coverCls}>{coverInner}</div></div>
      <div className="qf-cover-door r"><div className={coverCls}>{coverInner}</div></div>
    </div>
  );
  const orderDone = done && "number" in done ? done : null;
  const orderNo = orderDone ? `QTG-${orderDone.number}` : "QTG-1001";
  const rsvpDone: RsvpDone | null = done && "rsvp" in done ? done.rsvp
    : E && isRsvp ? { status: previewRsvp?.status ?? "yes", waitlisted: previewRsvp?.waitlisted ?? false, party: Math.min(2, Math.max(1, form.fields.find((f) => f.type === "rsvp")?.config.partyMax ?? 1)), name: "Sam", manageUrl: form.settings.rsvp.allowChange ? "#" : null, googleUrl: form.eventDate ? "#" : null, icsUrl: form.eventDate ? "#" : null }
      : null;
  const rsvpThanks = rsvpDone && (
    <div className="qf-done qf-rsvp-done" role="status" data-rsvp={rsvpDone.waitlisted ? "wait" : rsvpDone.status}>
      <h2 className="qf-title" data-sid="__title" data-kind="heading">{rsvpHeadline(form.settings.rsvp, rsvpDone.status, rsvpDone.waitlisted)}</h2>
      <p className="qf-intro" data-sid="__intro" data-kind="text">
        {fillMessage(form.thanks || DEFAULT_RSVP_THANKS, { name: (rsvpDone.name || "").split(" ")[0] || "there", business: businessName, form_title: form.title, guests: guestsText(rsvpDone.party) })}
      </p>
      {rsvpDone.status !== "no" && (form.eventDate || form.venue) && (
        <div className="qf-when">
          {form.eventDate && <div><b>{whenText(form.eventDate, form.settings.rsvp)}</b></div>}
          {form.venue && <div>{form.venue}</div>}
          {rsvpDone.party > 1 && <div>Party of {rsvpDone.party}</div>}
        </div>
      )}
      {rsvpDone.waitlisted && <p className="qf-help">We&apos;ll email you if a place opens up.</p>}
      {rsvpDone.status !== "no" && !rsvpDone.waitlisted && rsvpDone.googleUrl && (
        <div className="qf-cal">
          <a className="qf-btn qf-submit" data-sid="__submit" data-kind="button" href={rsvpDone.googleUrl} target="_blank" rel="noopener noreferrer" tabIndex={E ? -1 : undefined}>Add to Google Calendar</a>
          {rsvpDone.icsUrl && <a className="qf-cal-ics" href={rsvpDone.icsUrl} tabIndex={E ? -1 : undefined}>Apple / Outlook calendar (.ics)</a>}
        </div>
      )}
      {rsvpDone.manageUrl && <a className="qf-manage" href={rsvpDone.manageUrl} tabIndex={E ? -1 : undefined}>Change or cancel your RSVP</a>}
      {E && <div className="qf-sample">Sample reply. Guests see their own details.</div>}
      {done && <button type="button" className="qf-link-btn" onClick={another}>Send another RSVP</button>}
    </div>
  );
  const thanks = rsvpThanks || (
    <div className="qf-done" role="status">
      <h2 className="qf-title" data-sid="__title" data-kind="heading">You&apos;re in the queue!</h2>
      <p className="qf-intro" data-sid="__intro" data-kind="text">{fillMessage(form.thanks || DEFAULT_THANKS, { order_number: orderNo, business: businessName, form_title: form.title })}</p>
      <div>Your order number</div>
      <div className="num">{orderNo}</div>
      {E && <div className="qf-sample">Sample order number. Customers see their real one.</div>}
      {orderDone && (
        <>
          <div>Track your order any time:</div>
          <a className="lk" href={orderDone.trackingUrl}>{orderDone.trackingUrl}</a>
          <button type="button" className="qf-btn qf-submit" data-sid="__submit" data-kind="button" onClick={another}>Submit another order</button>
        </>
      )}
    </div>
  );

  const body = (
    <form key={formKey} className="qf-form" ref={formRef} noValidate onSubmit={onSubmit} onInput={recheck} onChange={recheck} aria-busy={sending || undefined}
>
      {!E && (
        <>
          <input type="hidden" name="__v" value={version ?? ""} />
          <input type="hidden" name="__k" value={clientKey} />
          {/* Left empty by people; bots that fill every box are turned away. */}
          <div className="qf-hp" aria-hidden="true"><label>Leave this empty<input type="text" name="__hp" tabIndex={-1} autoComplete="off" defaultValue="" /></label></div>
        </>
      )}
      {multi && form.design.adv.progress && (
        <div className="qf-prog">
          <div className="qf-prog-track"><span style={{ width: `${(((E ? 0 : shownPage) + 1) * 100 / pages.length).toFixed(1)}%` }} /></div>
          <div className="qf-step">{E ? `${pages.length} pages` : <>Step <b>{shownPage + 1}</b> of {pages.length}</>}</div>
        </div>
      )}
      {pages.map((pg, i) => (
        <PageSection key={i} hidden={!E && i !== shownPage} index={i} editing={E} pbLabel={pg.pb ? `Page ${i + 2}` : null}>
          {pg.blocks.map(({ f, i: idx }, k) => {
            const last = k === pg.blocks.length - 1 && !pg.pb;
            if (f.type === "submit") {
              return blk(idx, (
                <>
                  {askConsent && (
                    <label className="qf-check">
                      {/* Never pre-ticked: consent to texts must be the customer's own choice (carrier rules). */}
                      <input type="checkbox" name="__consent" tabIndex={ti} />
                      {" "}{consentText}
                    </label>
                  )}
                  {askConsent && legalReady() && (
                    <p className="qf-legal">See the <a href="/terms" target="_blank" rel="noopener">texting terms</a> and <a href="/privacy" target="_blank" rel="noopener">privacy policy</a>.</p>
                  )}
                  {paid && <TotalBox quote={quote} rate={feeRate} businessName={businessName} refund={refundText(form.settings.pay)} />}
                  {notice && <div className="qf-closed" role="status">{notice}</div>}
                  <div className="qf-nav">
                    {i > 0 && prevBtn(i)}
                    <button type="submit" className={`qf-btn qf-submit${fs("__submit", "button")}`} data-sid="__submit" data-kind="button" tabIndex={ti} disabled={blocked(i) || sending || leaving}>{leaving ? "Taking you to secure payment…" : sending ? (paid ? "Holding your tickets…" : "Sending…") : form.submitLabel || "Submit"}</button>
                  </div>
                </>
              ), last, f.id);
            }
            const content = <Block f={f} left={ticketsLeft} price={(unit) => money(shownPrice(unit, feeRate, form.settings.pay.feePayer))} editing={E} error={errors[f.id] ?? (E && forced?.state === "error" && fs(f.id, "input") ? "Please answer this question." : undefined)} fs={fs} art={artProps} prefill={invitee?.prefill[f.id]} />;
            if (!E && f.type === "image" && !srcOf(merge(IMG_DEFAULT, f.config.img).src, assetBase)) return null;
            return blk(idx, content, last, f.id);
          })}
          {pg.pb && blk(pg.pb.i, (
            <div className="qf-nav">
              {i > 0 && prevBtn(i)}
              <button type="button" className={`qf-btn qf-next${fs("__next", "button")}`} data-sid="__next" data-kind="button" onClick={() => nav(1)} tabIndex={ti} disabled={blocked(i)}>{pg.pb.f.config.next || "Next"}</button>
            </div>
          ), false, pg.pb.f.id)}
        </PageSection>
      ))}
    </form>
  );

  return (
    <>
      {fontLinks.map((h) => <link key={h} rel="stylesheet" href={h} />)}
      <style dangerouslySetInnerHTML={{ __html: css + selectCss }} />
      {E && onInsertArtwork && (
        <input ref={fileRef} type="file" hidden accept="image/png,image/jpeg,image/webp,image/svg+xml" aria-hidden="true"
          onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) onInsertArtwork(insertAt.current, file); }} />
      )}
      <div
        className={`qf-wrap qf-${L}${art ? themeArtClass(form.design.artLook) : " noart"}${E ? " editing" : ""}${fxOn && fxPaused ? " fx-paused" : ""}${sceneOn ? " has-scene" : ""}`}
        data-qf={form.id}
        style={{ ...themeVars(t), ...(art ? themeArtVars(form.design.artLook, L) : {}) } as React.CSSProperties}
        onClickCapture={E ? onEditClick : undefined}
        onDragOver={E && onInsertArtwork ? (e) => { if (!e.dataTransfer.types.includes("Files")) return; e.preventDefault(); setDrop(dropTarget(e)); } : undefined}
        onDragLeave={E ? (e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrop(null); } : undefined}
        onDrop={E && onInsertArtwork ? (e) => {
          e.preventDefault();
          const target = dropTarget(e);
          setDrop(null);
          const file = e.dataTransfer.files?.[0];
          if (file) onInsertArtwork(target.idx + (target.after ? 1 : 0), file);
        } : undefined}
      >
        <div className="qf">
          {art && L !== "background" && <div className="qf-art"><img src={art} alt={`${form.title} artwork`} /></div>}
          {art && L === "background" && <div className="qf-bg"><img src={art} alt="" /></div>}
          {sceneOn && <div className="qf-scene" aria-hidden="true"><i className="qf-scene-t" /><i className="qf-scene-b" /></div>}
          {fxOn && <div className="qf-fx" aria-hidden="true"><i /><i /><i /></div>}
          <div className="qf-main">
            {envelope || <div className={`qf-card${doors != null ? " qf-card-opening" : ""}${!E && env.on && envStage === "open" && coverShown ? " qf-env-arrived" : ""}`} ref={cardRef} style={doors != null ? { minHeight: doors } : undefined}>
              {showThanks || done ? thanks : coverShown ? coverPage
                : <div className={cover.on && (opened || doors != null) && cover.effect !== "none" ? `qf-opened${cover.effect === "unveil" ? " qf-opened-unveil" : ""}` : undefined}>{head}{closedMessage ? <div className="qf-closed">{closedMessage}</div> : body}</div>}
              {doorsEl}
            </div>}
            <div className="qf-powered">
              {isRsvp ? "RSVP" : "Order form"} by {businessName} · Powered by QueuedToGo
              {fxOn && (
                <button type="button" className="qf-fx-toggle" aria-pressed={fxPaused} tabIndex={ti} onClick={() => setFxPaused((p) => !p)}>
                  {fxPaused ? "Play background animation" : "Pause background animation"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function PageSection({ children, hidden, index, editing, pbLabel }: { children: ReactNode; hidden: boolean; index: number; editing: boolean; pbLabel: string | null }) {
  return (
    <>
      <section className="qf-page" data-page={index} hidden={hidden}>{children}</section>
      {editing && pbLabel && <div className="qf-pbmark">{pbLabel}</div>}
    </>
  );
}

export type ArtCtx = { assetBase: string; editing: boolean; selected: string | null; onResize?: (sid: string, widthPx: number) => void; /** The whole form (the live mock-up preview looks up its items, font and colour questions). */ form?: FormModel };

/** Required colour choice not made: on the question, or on the option the customer picked. */
function colourMissing(f: FormField, fd: FormData): string | null {
  const sw = f.config.swatches;
  if (f.type !== "colors" && sw?.selectable && sw.required && !fd.get(`${f.id}__color`)) return "Choose a colour.";
  if (f.type === "choice" || f.type === "multi") {
    const picked = new Set(fd.getAll(f.id).map(String));
    for (const [i, o] of f.options.entries()) {
      const m = f.config.optMeta?.[i]?.swatches;
      if (m?.selectable && m.required && picked.has(o.trim()) && !fd.get(`${f.id}__o${i}__color`)) return `Choose a colour for ${o.trim()}.`;
    }
  }
  return null;
}

/** An uploaded image with its own styling. In the editor, the selected one shows a drag handle to resize it. */
function ArtBlock({ sid, a, alt, assetBase, editing, selected, onResize }: { sid: string; a: ArtSettings; alt: string } & ArtCtx) {
  const src = srcOf(a.src, assetBase);
  if (!src) return null;
  const startDrag = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (!onResize) return;
    e.preventDefault();
    e.stopPropagation();
    const box = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
    const x0 = e.clientX, w0 = box.width, k = a.align === "center" ? 2 : a.align === "right" ? -1 : 1;
    const move = (m: PointerEvent) => onResize(sid, Math.round(Math.max(16, Math.min(2000, w0 + (m.clientX - x0) * k))));
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  return (
    <div className="qf-art-blk" data-sid={sid} data-kind="art">
      <span className="qf-art-in">
        <img src={src} alt={alt} />
        {editing && selected === sid && onResize && (
          <span className="qf-rsz" role="slider" aria-label="Drag to resize the artwork" aria-valuenow={a.w} tabIndex={-1} onPointerDown={startDrag} />
        )}
      </span>
    </div>
  );
}

/** Round colour swatches. When selectable, the customer's pick is submitted as `<name>`. */
function Swatches({ sid, s, name, label, editing, fs, labelledBy, describedBy, required }: { sid: string; s: SwatchSettings; name: string; label: string; editing: boolean; fs: (sid: string, kind: string) => string; labelledBy?: string; describedBy?: string; required?: boolean }) {
  const forcedSel = fs(sid, "swatch").includes("fs-selected");
  return (
    <div className={`qf-sw${fs(sid, "swatch")}`} data-sid={sid} data-kind="swatch" role={s.selectable ? "radiogroup" : "list"}
      aria-label={labelledBy ? undefined : label} aria-labelledby={labelledBy} aria-describedby={describedBy} aria-required={required || undefined}>
      {s.items.map((c, i) => {
        const dot = <span className="qf-sw-dot" style={{ background: c.color }} />;
        const text = s.labels && c.label ? <span className="qf-sw-l">{c.label}</span> : null;
        const title = c.label ? `${c.label} (${c.color})` : c.color;
        return s.selectable ? (
          <label key={i} className={`qf-sw-i${forcedSel && i === 0 ? " fs-selected" : ""}`} title={title}>
            <input type="radio" name={name} value={c.label ? `${c.label} (${c.color})` : c.color} aria-label={title} tabIndex={editing ? -1 : undefined} />
            {dot}{text}
          </label>
        ) : (
          <span key={i} className="qf-sw-i" title={title} role="listitem">{dot}{text}<span className="sr-only">{title}</span></span>
        );
      })}
    </div>
  );
}

/** A short or long answer with its character limits: the box stops at the most, and a counter shows how many are used. */
function LimitedText({ f, common, prefill }: { f: FormField; common: Record<string, unknown> & { id: string; "aria-describedby": string }; prefill?: string }) {
  const { min, max, set } = charLimits(f);
  const [n, setN] = useState(prefill?.length ?? 0);
  const show = set && f.config.showCount !== false;
  const hintId = `qc-${f.id}`;
  const rule = !set ? "" : min && f.config.maxChars ? `Between ${min} and ${max} characters.` : min ? `At least ${min} characters.` : `Up to ${max} characters.`;
  const props = {
    ...common, className: "qf-in", placeholder: f.placeholder || undefined, maxLength: max, minLength: min || undefined,
    "aria-describedby": set ? `${hintId} ${common["aria-describedby"]}` : common["aria-describedby"],
    onInput: (e: FormEvent<HTMLInputElement | HTMLTextAreaElement>) => setN(e.currentTarget.value.length),
    ...(prefill ? { defaultValue: prefill } : {}),
  };
  const near = f.config.maxChars ? n >= Math.ceil(max * 0.9) : false;
  return (
    <>
      {f.type === "long" ? <textarea {...props} /> : <input type="text" {...props} />}
      {set && (
        <div className="qf-count">
          <span id={hintId} className={show ? "qf-count-rule" : "sr-only"}>{rule}</span>
          {show && <span className={`qf-count-n${near ? " near" : ""}`} aria-hidden="true">{f.config.maxChars ? `${n}/${max}` : n}</span>}
        </div>
      )}
    </>
  );
}

function Block({ f: raw, editing, error, fs, art, left, price: showPrice = money, prefill }: { f: FormField; editing: boolean; error?: string; fs: (sid: string, kind: string) => string; art: ArtCtx; left?: Record<string, number> | null; /** Formats a unit price as shown to buyers (fee included when they pay it). */ price?: (unit: number) => string; /** A personal invitation's answer, filled in. */ prefill?: string }) {
  // Keep each option's original index, so per-option artwork, swatches and styles stay attached.
  const opts = raw.options.map((o, i) => ({ o: o.trim(), i })).filter((x) => x.o);
  const f = raw;
  const assetBase = art.assetBase;
  const ti = editing ? -1 : undefined;
  const req = f.required ? <span className="qf-req" aria-hidden="true">*</span> : null;
  const helpId = `qh-${f.id}`, errId = `qe-${f.id}`, inId = `q-${f.id}`;
  const describedBy = `${f.help ? helpId + " " : ""}${errId}`;
  const helpSid = `${f.id}__help`;
  const help = f.help ? <div className={`qf-help${fs(helpSid, "help")}`} data-sid={helpSid} data-kind="help" id={helpId}>{f.help}</div> : null;
  const mock = (f.type === "short" || f.type === "long") && f.config.mockup?.on && art.form ? <MockupPreview form={art.form} f={f} assetBase={assetBase} editing={editing} /> : null;
  const err = <div className="qf-ferr" id={errId} aria-live="polite">{error}</div>;
  const labSid = `${f.id}__label`;
  const lab = <label className={`qf-label${fs(labSid, "label")}`} data-sid={labSid} data-kind="label" htmlFor={inId}>{f.label}{req}</label>;
  const glab = <span className={`qf-label${fs(labSid, "label")}`} data-sid={labSid} data-kind="label" id={`ql-${f.id}`}>{f.label}{req}</span>;
  const fArt = f.config.art ? <ArtBlock sid={`${f.id}__art`} a={f.config.art} alt={f.config.art.alt} {...art} /> : null;
  const fSw = f.config.swatches && f.type !== "colors" ? <Swatches sid={`${f.id}__sw`} s={f.config.swatches} name={`${f.id}__color`} label={`${f.label || "Question"}: colours`} editing={editing} fs={fs} /> : null;
  const wrap = (kind: string, inner: ReactNode) => {
    const pos = f.config.art?.pos ?? "above";
    const body = !fArt ? inner
      : pos === "left" || pos === "right" ? <div className={`qf-media qf-media-${pos}`}>{fArt}<div className="qf-media-t">{inner}</div></div>
        : pos === "below" ? <>{inner}{fArt}</> : <>{fArt}{inner}</>;
    return <div className={`qf-field${error ? " invalid" : ""}${fs(f.id, kind)}`} data-sid={f.id} data-kind={kind}>{body}{fSw}{err}</div>;
  };
  const locked = isLocked(f);
  const common = { id: inId, name: f.id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined, "aria-required": (f.required && !locked) || undefined, tabIndex: ti };

  switch (f.type) {
    case "heading": return <h3 className={`qf-h${fs(f.id, "heading")}`} data-sid={f.id} data-kind="heading">{f.label}</h3>;
    case "text": return <p className={`qf-p${fs(f.id, "text")}`} data-sid={f.id} data-kind="text">{f.label}</p>;
    case "divider": return <hr className="qf-hr" data-sid={f.id} data-kind="divider" />;
    case "button": {
      const u = safeUrl(f.config.url);
      return <a className={`qf-btn qf-link${fs(f.id, "button")}`} data-sid={f.id} data-kind="button" href={u || "#"} target="_blank" rel="noopener noreferrer" tabIndex={ti}>{f.label} <span aria-hidden="true">↗</span></a>;
    }
    case "image": {
      const g = merge(IMG_DEFAULT, f.config.img), src = srcOf(g.src, assetBase);
      if (!src) return editing ? <div className="qf-img-empty" data-sid={f.id} data-kind="image">This artwork block has no image yet. Select it and choose a file.</div> : null;
      const link = safeUrl(g.link);
      const img = <img src={src} alt={String(g.alt || "")} />;
      return (
        <figure className="qf-img" data-sid={f.id} data-kind="image">
          {link ? <a className="qf-img-in" href={link} target="_blank" rel="noopener noreferrer" tabIndex={ti}>{img}</a> : <span className="qf-img-in">{img}</span>}
        </figure>
      );
    }
    case "short": case "long": {
      // Long answers, and short answers with a character limit (locked short answers stay a plain box below).
      if (f.type === "long" || (!locked && charLimits(f).set)) return wrap("input", <>{lab}{help}<LimitedText f={f} common={common} prefill={prefill} />{mock}</>);
    }
    // falls through
    case "email": case "phone": case "date": case "number": {
      const type = { short: "text", email: "email", phone: "tel", date: "date", number: "number" }[f.type];
      return wrap("input", <>{lab}{help}<input className="qf-in" type={type} placeholder={f.placeholder || undefined}
        inputMode={f.type === "phone" ? "tel" : undefined} autoComplete={f.type === "phone" ? "tel" : f.type === "email" ? "email" : undefined}
        {...(locked ? { value: String(f.config.value ?? ""), disabled: true, readOnly: true } : prefill ? { defaultValue: prefill } : {})} {...common} />{mock}</>);
    }
    case "icons": {
      const many = f.config.multiple === true, px = ICON_SIZES.find(([k]) => k === (f.config.iconSize ?? "medium"))?.[1] ?? 48;
      return wrap("choice", <>{glab}{help}
        <div className={`qf-opts qf-icons st-${f.config.iconStyle ?? "puff"}`} role={many ? "group" : "radiogroup"} aria-labelledby={`ql-${f.id}`} aria-describedby={describedBy}
          aria-required={(!many && f.required) || undefined} style={{ ["--ic" as string]: `${px}px` }}>
          {opts.map(({ o, i }) => {
            const sid = `${f.id}__o${i}`, key = f.config.icons?.[i] ?? "love", own = f.config.iconColors?.[i] || "";
            return (
              <label key={i} className={`qf-opt qf-ic${own ? " has-icc" : ""}${fs(sid, "option")}`} data-sid={sid} data-kind="option"
                style={own ? { ["--icc" as string]: own } : undefined}>
                <input type={many ? "checkbox" : "radio"} name={f.id} value={o} tabIndex={ti} />
                <span><StitchedIcon id={`${f.id}-${i}`} d={ICONS[key as IconKey]?.d ?? ICONS.love.d} /><span className="qf-ic-t">{o}</span></span>
              </label>
            );
          })}
        </div></>);
    }
    case "colors":
      return wrap("field", <>{glab}{help}{f.config.swatches && (
        <Swatches sid={`${f.id}__sw`} s={f.config.swatches} name={f.id} label={f.label || "Colour"} editing={editing} fs={fs}
          labelledBy={`ql-${f.id}`} describedBy={describedBy} required={f.required} />
      )}</>);
    case "dropdown":
      return wrap("input", <>{lab}{help}<select className="qf-in" defaultValue="" {...common}><option value="">Choose…</option>{opts.map(({ o, i }) => <option key={i} value={o}>{optionPrice(f, i) > 0 ? `${o} · ${showPrice(optionPrice(f, i))}` : o}</option>)}</select></>);
    case "choice": case "multi": {
      const ty = f.type === "choice" ? "radio" : "checkbox", list = f.config.display === "list";
      return wrap("choice", <>{glab}{help}
        <div className={`qf-opts${list ? " list" : ""}`} role={f.type === "choice" ? "radiogroup" : "group"} aria-labelledby={`ql-${f.id}`} aria-describedby={describedBy}>
          {opts.map(({ o, i }) => {
            const sid = `${f.id}__o${i}`, m = f.config.optMeta?.[i];
            const oArt = m?.art ? <ArtBlock sid={`${sid}__art`} a={m.art} alt={m.art.alt || o} {...art} /> : null;
            const price = optionPrice(f, i) > 0 ? <span className="qf-price"> {showPrice(optionPrice(f, i))}</span> : null;
            const text = oArt ? <span className={`qf-opt-c ${m!.art!.pos}`}>{oArt}<span className="qf-opt-t">{o}{price}</span></span> : <>{o}{price}</>;
            const optLabel = (
              <label key={i} className={`${list ? "qf-li" : "qf-opt"}${fs(sid, "option")}`} data-sid={sid} data-kind="option">
                <input type={ty} name={f.id} value={o} tabIndex={ti} /><span>{text}</span>
              </label>
            );
            return m?.swatches ? (
              <div key={i} className="qf-optw">
                {optLabel}
                <Swatches sid={`${sid}__sw`} s={m.swatches} name={`${sid}__color`} label={`${o}: colours`} editing={editing} fs={fs} />
              </div>
            ) : optLabel;
          })}
        </div></>);
    }
    case "rsvp":
      return wrap("choice", <>{glab}{help}<RsvpChoices f={f} editing={editing} fs={fs} art={art} describedBy={describedBy} /></>);
    case "sizes":
      return wrap("input", <>{glab}{help}
        <div className="qf-sizes" role="group" aria-labelledby={`ql-${f.id}`}>
          {opts.map(({ o, i }) => <label key={i}>{o}{optionPrice(f, i) > 0 && <span className="qf-price"> {showPrice(optionPrice(f, i))}</span>}<input className="qf-in" type="number" min={0} inputMode="numeric" name={f.id} data-size={o} placeholder="0" tabIndex={ti} /></label>)}
        </div></>);
    case "tickets":
      return wrap("input", <>{glab}{help}
        <div className="qf-tickets" role="group" aria-labelledby={`ql-${f.id}`}>
          {opts.map(({ o, i }) => {
            const t = f.config.tickets?.[i];
            if (!t) return null;
            const remaining = left && t.id in left ? left[t.id] : null;
            const soldOut = !editing && remaining === 0;
            const ended = (!editing && salesEnded(t)) || soldOut;
            const max = remaining != null && !editing ? Math.min(maxPerOrder(t), remaining) : maxPerOrder(t);
            const qid = `q-${f.id}-t${i}`;
            return (
              <div key={i} className={`qf-tt${ended ? " ended" : ""}`}>
                <label className="qf-tt-name" htmlFor={qid}>
                  <span>{o}</span>
                  <span className="qf-tt-price">{t.price > 0 ? showPrice(t.price) : "Free"}</span>
                  {soldOut ? <span className="qf-tt-note qf-tt-out">Sold out</span>
                    : ended ? <span className="qf-tt-note">Sales have ended</span>
                    : remaining != null && remaining <= 20 ? <span className="qf-tt-note">{remaining} left</span>
                    : t.ends ? <span className="qf-tt-note">Sales end {new Date(t.ends).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span> : null}
                </label>
                {/* Every type keeps its box (read-only once sales end), so the answers line up with the types on the server. */}
                <span className="qf-tt-q">
                  <input className="qf-in" id={qid} type="number" name={f.id} min={0} max={max} step={1} inputMode="numeric" placeholder="0"
                    readOnly={ended} aria-label={`${o}: number of tickets`} tabIndex={ended ? -1 : ti} {...(ended ? { defaultValue: "0" } : {})} />
                </span>
              </div>
            );
          })}
        </div></>);
    case "upload":
      return wrap("input", <>{glab}{help}
        <label className="qf-upload" htmlFor={inId}><span><b>Choose a file</b> or drop it here</span></label>
        <input type="file" id={inId} name={f.id} accept="image/*,.pdf" hidden tabIndex={ti} /></>);
  }
  return null;
}

/** Yes / No / Maybe buttons, styled exactly like choice options (so every Design setting applies), plus the guest count. */
export function RsvpChoices({ f, editing, fs, art, describedBy, initial, initialParty }: {
  f: FormField; editing: boolean; fs: (sid: string, kind: string) => string; art: ArtCtx; describedBy?: string;
  /** The change-RSVP page: the guest's current answer and guest count. */
  initial?: RsvpStatus; initialParty?: number;
}) {
  const ti = editing ? -1 : undefined;
  const max = Math.max(1, f.config.partyMax ?? 1);
  return (
    <>
      <div className="qf-opts" role="radiogroup" aria-labelledby={`ql-${f.id}`} aria-describedby={describedBy}>
        {RSVP_KEYS.map((key, i) => {
          const o = (f.options[i] ?? "").trim();
          if (!o) return null;
          const sid = `${f.id}__o${i}`, m = f.config.optMeta?.[i];
          const oArt = m?.art ? <ArtBlock sid={`${sid}__art`} a={m.art} alt={m.art.alt || o} {...art} /> : null;
          const text = oArt ? <span className={`qf-opt-c ${m!.art!.pos}`}>{oArt}<span className="qf-opt-t">{o}</span></span> : o;
          const label = (
            <label key={key} className={`qf-opt${fs(sid, "option")}`} data-sid={sid} data-kind="option" data-rsvp={key}>
              <input type="radio" name={f.id} value={key} tabIndex={ti} defaultChecked={initial === key} /><span>{text}</span>
            </label>
          );
          return m?.swatches ? (
            <div key={key} className="qf-optw">
              {label}
              <Swatches sid={`${sid}__sw`} s={{ ...m.swatches, selectable: false }} name={`${sid}__color`} label={`${o}: colours`} editing={editing} fs={fs} />
            </div>
          ) : label;
        })}
      </div>
      {max > 1 && (
        <div className={`qf-party${fs(`${f.id}__party`, "input")}`} data-sid={`${f.id}__party`} data-kind="input">
          <label className="qf-help" htmlFor={`q-${f.id}-party`}>{f.config.partyLabel}</label>
          <input className="qf-in" id={`q-${f.id}-party`} type="number" name={`${f.id}__party`} min={1} max={max} step={1} inputMode="numeric" tabIndex={ti}
            defaultValue={initialParty && initialParty > 0 ? Math.min(initialParty, max) : 1} />
        </div>
      )}
    </>
  );
}

/** A few small four-point twinkles in the accent colour, placed around the edges of the cover. */
const SPARKS: [number, number, number, number][] = [
  [6, 8, 10, 0], [18, 3, 7, 1.6], [84, 6, 12, 0.8], [94, 14, 7, 2.4], [3, 34, 8, 3.1], [96, 40, 9, 1.2], [8, 62, 7, 2.0],
  [92, 66, 11, 0.4], [14, 90, 9, 2.8], [30, 96, 6, 1.0], [70, 95, 8, 3.4], [88, 88, 7, 1.8], [50, 2, 6, 2.6], [60, 98, 6, 0.2],
];
/**
 * An icon in one of three styles (chosen by the question's icon style, in CSS):
 * - 3D embroidery: raised satin stitching with light on top and shading underneath, and a stitched border;
 * - embroidered: a running-stitch outline that fills with satin stitching when chosen;
 * - glossy 3D: a smooth shaded icon with a shine.
 * Colours come from the form (currentColor). Gradient and pattern ids are unique per icon.
 */
function StitchedIcon({ id, d }: { id: string; d: string }) {
  const k = id.replace(/[^A-Za-z0-9_-]/g, ""), pat = `qf-sat-${k}`, hl = `qf-hl-${k}`, sh = `qf-sh-${k}`;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="qf-stitch">
      <defs>
        <pattern id={pat} width="1.3" height="1.3" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <rect width="1.3" height="1.3" fill="currentColor" />
          <rect width=".42" height="1.3" fill="#fff" fillOpacity=".28" />
          <rect x=".9" width=".18" height="1.3" fill="#000" fillOpacity=".18" />
        </pattern>
        <radialGradient id={hl} cx=".32" cy=".26" r=".78">
          <stop offset="0" stopColor="#fff" stopOpacity=".7" />
          <stop offset=".42" stopColor="#fff" stopOpacity=".12" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={sh} x1="0" y1="0" x2=".25" y2="1">
          <stop offset=".45" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".38" />
        </linearGradient>
      </defs>
      <path className="qf-st-solid" d={d} fillRule="evenodd" />
      <path className="qf-st-fill" d={d} fill={`url(#${pat})`} fillRule="evenodd" />
      <path className="qf-st-shade" d={d} fill={`url(#${sh})`} fillRule="evenodd" />
      <path className="qf-st-light" d={d} fill={`url(#${hl})`} fillRule="evenodd" />
      <path className="qf-st-shadow" d={d} transform="translate(.35 .45)" />
      <path className="qf-st-line" d={d} />
    </svg>
  );
}

function Sparkles() {
  return (
    <span className="qf-sparkles" aria-hidden="true">
      {SPARKS.map(([x, y, size, delay], i) => (
        <span key={i} className="qf-spark" style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, animationDelay: `${delay}s` }} />
      ))}
    </span>
  );
}

const PAPER_TEX: Record<string, [string, number, number]> = { linen: ["linen", 7, 9], grain: ["grain", 30, 120], dots: ["dots", 14, 16], stripes: ["stripes", 8, 18] };
const LINER_TEX: Record<string, [string, number]> = { dots: ["dots", 12], checks: ["checks", 16], waves: ["waves", 18], grid: ["grid", 12] };

/** CSS variables for an envelope's paper texture, liner pattern, seal and ink colours. */
function envLook(env: EnvelopeSettings): Record<string, string> {
  const out: Record<string, string> = {};
  const paper = PAPER_TEX[env.paper];
  const holPaper = holidayLinerUrl(env.paper, env.color && lum(env.color) < 0.3 ? "#FFFFFF" : "#000000", 0.13);
  if (holPaper) { out["--paper"] = holPaper.url; out["--paper-s"] = `${holPaper.size}px`; }
  else if (paper) {
    const dark = env.color ? lum(env.color) < 0.3 : false;
    const u = texUrl(paper[0], dark ? "#FFFFFF" : "#000000", paper[1], paper[2]);
    if (u) { out["--paper"] = u; out["--paper-s"] = `${paper[2]}px`; }
  }
  const hol = holidayLinerUrl(env.linerPattern);
  if (hol) { out["--liner-pat"] = hol.url; out["--liner-pat-s"] = `${hol.size}px ${hol.size}px`; }
  else if (env.linerPattern === "plain") out["--liner-pat"] = "linear-gradient(transparent,transparent)";
  else if (LINER_TEX[env.linerPattern]) {
    const [id, size] = LINER_TEX[env.linerPattern];
    const u = texUrl(id, "#FFFFFF", 28, size);
    if (u) { out["--liner-pat"] = u; out["--liner-pat-s"] = `${size}px ${size}px`; }
  }
  if (env.sealColor) out["--seal"] = env.sealColor;
  // Letters on the seal: pressed in dark on light wax, in light on dark wax.
  const wax = env.sealColor || env.liner;
  if (wax && lum(wax) < 0.18) out["--seal-ink"] = "color-mix(in srgb, " + wax + " 25%, #FFFFFF)";
  if (env.ink) out["--env-ink"] = env.ink;
  return out;
}

/**
 * A sealed envelope holding the invitation card. Tapping the seal lifts the flap, the card slides up
 * out of the envelope, and the envelope falls away; then the real cover card takes its place.
 */
function Envelope({ label, stage, env, seal, sealText, frontFont, editing, onOpen, children }: {
  label: string; stage: "sealed" | "opening" | "open"; env: EnvelopeSettings; seal: ReactNode; sealText: string; frontFont: string; editing: boolean; onOpen: () => void; children: ReactNode;
}) {
  const scene = useRef<HTMLDivElement>(null);
  const [vars, setVars] = useState<Record<string, string>>({});
  // Measure once the opening starts: how far the card travels, and how much it grows to the full card width.
  useEffect(() => {
    if (stage !== "opening" || !scene.current) return;
    const sc = scene.current, group = sc.querySelector<HTMLElement>(".qf-env"), card = sc.querySelector<HTMLElement>(".qf-env-card"), slot = sc.querySelector<HTMLElement>(".qf-env-slot");
    if (!group || !card || !slot) return;
    const top = slot.getBoundingClientRect().top - sc.getBoundingClientRect().top;
    // --qc: how far the card first rises out of the envelope (most of it showing above the envelope's top).
    setVars({ "--qa": `${Math.round(top)}px`, "--qb": `${Math.round(group.offsetHeight + 40)}px`, "--qc": `${Math.round(Math.min(card.offsetHeight * 0.55, group.offsetHeight * 0.85))}px`, "--qg": String(Math.max(1, sc.offsetWidth / card.offsetWidth).toFixed(3)) });
  }, [stage]);
  const style = { ...(env.color ? { "--env": env.color } : {}), ...(env.liner ? { "--liner": env.liner } : {}), ...envLook(env), ...vars } as React.CSSProperties;
  const cls = `qf-env-scene ${stage} env-flap-${env.flap} env-seal-${env.sealShape} env-size-${env.size}${env.glow ? " env-glow" : ""}`;
  const folds = env.flap === "rounded" ? "M0 0 Q50 92 100 0 M0 100 L41 60 M100 100 L59 60" : env.flap === "straight" ? "M0 33 L100 33 M0 100 L41 62 M100 100 L59 62" : "M0 0 L50 54 L100 0 M0 100 L41 60 M100 100 L59 60";
  return (
    <div ref={scene} className={cls} style={style}>
      <h2 className="qf-vh">{label}</h2>
      <div className="qf-env">
        <div className="qf-env-back"><i className="qf-env-paper" /><div className="qf-env-liner" /></div>
        <div className="qf-env-slot" aria-hidden="true" inert><div className="qf-env-mover">{children}</div></div>
        <div className="qf-env-front">
          <i className="qf-env-paper" />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={folds} /></svg>
          {env.front && <div className="qf-env-addr" style={{ fontFamily: frontFont }}>{env.front}</div>}
        </div>
        <div className="qf-env-flap"><div className="qf-env-flap-out"><i className="qf-env-paper" />{env.flap === "pointed" && <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 L50 100 L100 0" /></svg>}</div><div className="qf-env-flap-in" /></div>
        <button type="button" className="qf-env-seal" onClick={editing ? undefined : onOpen} tabIndex={editing ? -1 : undefined} aria-label={`${sealText ? `${sealText}: ` : ""}${env.prompt || "Open your invitation"}`} disabled={stage !== "sealed"}>
          <span className="qf-env-wax">{seal}</span>
        </button>
      </div>
      {env.prompt && <p className="qf-env-prompt" aria-hidden="true">{env.prompt}</p>}
    </div>
  );
}

/**
 * The running total above the pay button. When the buyer pays the booking fee, each line shows its all-in amount
 * (matching the prices on the form), the fee is itemized underneath, and the total is the most prominent figure.
 */
function TotalBox({ quote, rate, businessName, refund }: { quote: Quote | null; rate: number; businessName: string; refund: string }) {
  const lines = quote?.lines.filter((l) => l.qty > 0) ?? [];
  const guestFee = quote?.feePayer === "guest" ? quote.fee : 0;
  const allIn = (l: Quote["lines"][number]) => l.amount + (quote?.feePayer === "guest" ? unitFee(l.unit, rate) * l.qty : 0);
  return (
    <div className="qf-total" aria-live="polite">
      {lines.length > 0 ? (
        <ul className="qf-total-lines">
          {lines.map((l, k) => (
            <li key={k}><span>{l.name}{l.qty > 1 ? ` × ${l.qty}` : ""}</span><span>{l.amount > 0 ? money(allIn(l), true) : "Free"}</span></li>
          ))}
        </ul>
      ) : <p className="qf-help">Your total appears here as you choose.</p>}
      <div className="qf-total-sum"><span>Total</span><b>{money(quote?.total ?? 0, true)}</b></div>
      {guestFee > 0 && <p className="qf-help qf-total-fee">Includes a {money(guestFee, true)} online booking fee charged by QueuedToGo for taking this order online.</p>}
      <p className="qf-help">Paid securely to {businessName}. {refund}</p>
    </div>
  );
}
