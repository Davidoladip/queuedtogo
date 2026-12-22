import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { NavIcon as Kind } from "@/lib/site-nav";
import { SIGNUP } from "@/lib/site-nav";
import type { Feature, Shot } from "@/lib/marketing/products";
import { TEMPLATES, type TemplateGroup } from "@/lib/templates";
import { NavIcon, Arrow } from "./NavIcon";

/** Shared sections for the product, solution and resource pages. */

export function PageHero({ eyebrow, icon, title, lede, children, art, note }: {
  eyebrow?: string; icon?: Kind; title: string; lede?: string; children?: ReactNode; art?: ReactNode; note?: string;
}) {
  return (
    <section className={`pg-hero${art ? "" : " solo"}`} aria-labelledby="pg-title">
      <div className="hm-in pg-hero-in">
        <div>
          {eyebrow && <p className="pg-eyebrow">{icon && <span className="sn-ic"><NavIcon kind={icon} size={18} /></span>}{eyebrow}</p>}
          <h1 id="pg-title">{title}</h1>
          {lede && <p className="pg-lede">{lede}</p>}
          {children && <div className="pg-cta">{children}</div>}
          {note && <p className="pg-note">{note}</p>}
        </div>
        {art}
      </div>
    </section>
  );
}

/** A real screenshot of the product, with a link that opens the live demo it came from. */
export function DemoShot({ shot, href, label, note, priority }: { shot: Shot; href: string; label: string; note: string; priority?: boolean }) {
  return (
    <figure className="pg-frame">
      <Link href={href} className="pg-shot" aria-label={`${label} (opens the demo)`}>
        <Image src={shot.src} alt={shot.alt} width={shot.w} height={shot.h} sizes="(max-width: 960px) 92vw, 560px" priority={priority} />
      </Link>
      <figcaption><span>{note}</span><Link href={href}>{label} →</Link></figcaption>
    </figure>
  );
}

export function SectionHead({ id, title, sub, center }: { id: string; title: string; sub?: string; center?: boolean }) {
  return (
    <div className={`pg-head${center ? " center" : ""} rv`}>
      <h2 id={id} className="hm-h2">{title}</h2>
      {sub && <p className="hm-sub">{sub}</p>}
    </div>
  );
}

export function FeatureGrid({ items }: { items: Feature[] }) {
  return (
    <ul className="pg-feats">
      {items.map((f) => (
        <li key={f.title} className="pg-feat rv">
          {f.icon && <span className="sn-ic"><NavIcon kind={f.icon} /></span>}
          <h3>{f.title}</h3>
          <p>{f.desc}</p>
        </li>
      ))}
    </ul>
  );
}

export function Flow({ steps }: { steps: { title: string; text: string }[] }) {
  return (
    <ol className="pg-flow" style={{ ["--n" as string]: Math.min(steps.length, 5) }}>
      {steps.map((s) => <li key={s.title} className="rv"><b>{s.title}</b><span>{s.text}</span></li>)}
    </ol>
  );
}

export function CtaBand({ title = "Start your first event today.", text = "No credit card required. Build and test before you publish.", secondary }: {
  title?: string; text?: string; secondary?: { href: string; label: string };
}) {
  return (
    <section className="pg-sec" aria-label="Get started">
      <div className="hm-in">
        <div className="pg-band rv">
          <div><h2>{title}</h2><p>{text}</p></div>
          <div className="pg-cta">
            <Link href={SIGNUP} className="hb hb-primary hb-lg">Get Started Free <Arrow /></Link>
            <Link href={secondary?.href ?? "/demos"} className="hb hb-glass hb-lg">{secondary?.label ?? "Explore Live Demos"}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Starter templates of one kind, each opening its live demo. */
export function TemplateCards({ group, limit = 3 }: { group: TemplateGroup; limit?: number }) {
  const list = TEMPLATES.filter((t) => t.group === group).slice(0, limit);
  return (
    <ul className="pg-cards">
      {list.map((t) => (
        <li key={t.key} className="rv">
          <Link href={`/demo/template/${t.key}`} className="pg-card">
            <span className="pg-card-art"><Image src={`/site/templates/${t.key}.webp`} alt={`The ${t.name} template on a phone.`} width={720} height={450} sizes="(max-width: 620px) 92vw, 380px" /></span>
            <span className="pg-card-tx">
              <b>{t.name}</b>
              <span>{t.blurb}</span>
              <em>Try it →</em>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
