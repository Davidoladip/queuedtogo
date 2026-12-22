import Image from "next/image";
import Link from "next/link";
import { PASSES, PASS_ORDER } from "@/lib/plans";
import { FAQ } from "@/lib/faq";
import { PLATFORM_FEE_RATE } from "@/lib/payments";
import { MoneyFlow } from "@/components/art/Art";
import { HeroOrbit } from "./HeroOrbit";
import { FormShowcase, SeasonPreview } from "./FormShowcase";
import { SHOWCASE, SEASONS, SEASON_KEYS } from "@/lib/samples/showcase";
import { HowItWorks } from "./HowItWorks";
import { PricingPlans } from "./PricingPlans";
import { MarketingShell } from "@/components/site/MarketingShell";
import { NavIcon, Arrow } from "@/components/site/NavIcon";
import { SOLUTIONS, type NavIcon as NavIconKind } from "@/lib/site-nav";

/** The public homepage (signed-out visitors). Every claim here is something the product does today. */
const pct = (r: number) => `${+(r * 100).toFixed(1)}%`;
const feeRange = `${pct(Math.min(...Object.values(PLATFORM_FEE_RATE)))} to ${pct(Math.max(...Object.values(PLATFORM_FEE_RATE)))}`;

/** The six solution pages, each with the homepage card's art class and a one-line summary. */
const USES = [
  { k: "embroidery", d: "Embroidery, printing or engraving at the stand: take personalised orders, make them in order and text each guest when theirs is ready." },
  { k: "brands", d: "Forms that look like the client's brand, a production line behind them and updates that go out on their own." },
  { k: "planners", d: "Registration with session picks, a guest list for the door and confirmation emails with calendar links." },
  { k: "popup", d: "A QR code on the table, orders on your board, and pickup by order number." },
  { k: "weddings", d: "Invitations in a sealed envelope, RSVPs with plus-ones and a waitlist, and a door list." },
  { k: "tickets", d: "Ticket types, limits and sales end dates, paid to your own Stripe or Square account." },
].map((u, i) => ({ ...u, href: SOLUTIONS[i].href, t: SOLUTIONS[i].label }));

const AUDIENCES: { title: string; desc: string; href: string; icon: NavIconKind }[] = [
  { title: "Live Event Vendors", desc: "Manage orders, queues and on-site guest experiences.", href: "/products/live-orders", icon: "store" },
  { title: "Ticketed Event Hosts", desc: "Create events, sell tickets and manage attendees.", href: "/products/event-ticketing", icon: "tickets" },
  { title: "Invitation & RSVP Experiences", desc: "Create beautiful digital invitations and manage RSVPs.", href: "/products/digital-invitations", icon: "mail" },
];

export function Landing() {
  return (
    <MarketingShell>
        {/* 2 · Hero */}
        <section className="hh" aria-labelledby="hm-title">
          <div className="hh-light" aria-hidden="true" />
          <div className="hm-in hh-in">
            <div className="hh-copy">
              <h1 id="hm-title">
                <span>Every event.</span> <span>Every order.</span> <span>Every detail.</span> <span className="hh-motion">In motion.</span>
              </h1>
              <p className="hh-tag">Excellence in every experience.</p>
              <p className="hh-lede">Manage live orders, create unforgettable guest experiences and keep your entire event running smoothly — all from one platform.</p>
              <p className="hh-note">No credit card required. Build and test before you publish.</p>
            </div>
            <HeroOrbit />
            {/* Three entry points by audience. Each opens its product page, which carries sign-up and a live demo. */}
            <nav className="hh-aud" aria-label="Find the QueuedToGo experience for you">
              {AUDIENCES.map((a) => (
                <Link key={a.href} href={a.href} className="hh-aud-card">
                  <span className="hh-aud-ic" aria-hidden="true"><NavIcon kind={a.icon} size={24} /></span>
                  <span className="hh-aud-tx"><b>{a.title}</b><small>{a.desc}</small></span>
                  <span className="hh-aud-go" aria-hidden="true"><Arrow /></span>
                </Link>
              ))}
            </nav>
          </div>
        </section>

        {/* 3 · Positioning */}
        <section className="hv" aria-labelledby="hm-value">
          <div className="hm-in">
            <p id="hm-value" className="hv-statement rv">
              For live activations, pop-ups and events of every kind: from the first form to the final pickup, <b>QueuedToGo</b> keeps orders, guests and your team moving together, in one workspace.
            </p>
            <ul className="hv-facts rv" aria-label="What's included">
              <li><b>QR code ordering</b><span>Customers order from their phone</span></li>
              <li><b>Production board</b><span>Every order, in the order to make it</span></li>
              <li><b>Texts and email</b><span>Updates as orders move</span></li>
              <li><b>Stripe and Square</b><span>Paid into your own account</span></li>
              <li><b>RSVP and check-in</b><span>Guest lists at the door</span></li>
            </ul>
          </div>
        </section>

        {/* 4 · How it works */}
        <section id="how" className="hs" aria-labelledby="hm-how">
          <div className="hm-in">
            <div className="hs-head rv">
              <h2 id="hm-how" className="hm-h2">How QueuedToGo works</h2>
              <p className="hm-sub">From first idea to event day in three steps.</p>
            </div>
            <ol className="hs-steps">
              <li className="hs-step rv">
                <div className="hs-art hs-art-1" aria-hidden="true">
                  <div className="hs-sheet"><i /><i /><i className="w" /><b /></div>
                  <div className="hs-swatches"><i /><i /><i /><i /></div>
                </div>
                <span className="hs-n">01</span>
                <h3>Create</h3>
                <p>Build your order form, ticketing page or invitation, with your own artwork, colours and fonts.</p>
              </li>
              <li className="hs-step rv">
                <div className="hs-art hs-art-3" aria-hidden="true">
                  <div className="hs-qr"><svg viewBox="0 0 7 7" shapeRendering="crispEdges"><path d="M0 0h3v3H0zM4 0h3v3H4zM0 4h3v3H0zM4 4h1v1H4zM6 4h1v1H6zM5 5h1v1H5zM4 6h1v1H4zM6 6h1v1H6z" /></svg><span>queuedtogo.com/f/…</span></div>
                </div>
                <span className="hs-n">02</span>
                <h3>Share</h3>
                <p>Send your unique link, or print your QR code for the table, the door or the invitation.</p>
              </li>
              <li className="hs-step rv">
                <div className="hs-art hs-art-2" aria-hidden="true">
                  <div className="hs-cols"><span><i /><i /></span><span><i /></span><span><i /><i /><i /></span></div>
                </div>
                <span className="hs-n">03</span>
                <h3>Manage</h3>
                <p>Track submissions, coordinate your team and keep customers and guests updated automatically.</p>
              </li>
            </ol>
            <div className="hs-more rv"><Link href="/getting-started" className="hb hb-secondary">See how to get started <Arrow /></Link><Link href="/templates" className="hb hb-secondary">Explore Templates</Link></div>
          </div>
        </section>

        {/* 5 · Feature showcase */}
        <section id="features" className="hf" aria-labelledby="hm-feat">
          <div className="hm-in">
            <div className="hs-head rv">
              <h2 id="hm-feat" className="hm-h2">Everything an event runs on</h2>
              <p className="hm-sub">Seven tools that work as one.</p>
            </div>
            <div className="bento">
              <article className="bt bt-builder rv">
                <div className="bt-tx"><h3>Custom form builder</h3><p>Design order forms, tickets and invitations that look like your brand.</p></div>
                <Image src="/home/builder.webp" alt="The QueuedToGo form builder: questions on the left, a live preview of a festival order form on the right." width={1232} height={760} sizes="(max-width: 900px) 92vw, 640px" className="bt-shot" />
              </article>
              <article className="bt bt-board rv">
                <div className="bt-tx"><h3>Production board</h3><p>Every order is a card. Drag it from stage to stage until it&apos;s ready.</p></div>
                <div className="bt-lanes" aria-hidden="true">
                  {[["New", ["QTG-1046", "QTG-1047", "QTG-1048"]], ["Making", ["QTG-1044", "QTG-1045"]], ["Ready", ["QTG-1043"]]].map(([l, cards], i) => (
                    <div key={l as string} className="bt-lane"><small>{l as string}</small>
                      {(cards as string[]).map((c, j) => <i key={c} style={{ ["--d" as string]: `${(i + j) * 0.6}s` }}><em>{c}</em><u /><u /></i>)}
                    </div>
                  ))}
                </div>
              </article>
              <article className="bt bt-guests rv">
                <div className="bt-tx"><h3>Guests and RSVP</h3><p>Replies, plus-ones, capacity, a waitlist and door check-in.</p></div>
                <div className="bt-ring" aria-hidden="true"><svg viewBox="0 0 42 42"><circle cx="21" cy="21" r="15.9" className="t" /><circle cx="21" cy="21" r="15.9" className="a" /><circle cx="21" cy="21" r="15.9" className="b" /></svg><b>Coming</b></div>
              </article>
              <article className="bt bt-sms rv">
                <div className="bt-tx"><h3>Automatic text updates</h3><p>Customers hear the moment their order moves.</p></div>
                <div className="bt-bubbles" aria-hidden="true"><span>We&apos;ve started your order</span><span>Your order is ready</span></div>
              </article>
              <article className="bt bt-event rv">
                <div className="bt-tx"><h3>Event-day operations</h3><p>Find any order in seconds and hand it over.</p></div>
                <div className="bt-search" aria-hidden="true"><i />1043<span>QTG-1043 · Lena Ortiz</span></div>
              </article>
              <article className="bt bt-pay rv">
                <div className="bt-tx"><h3>Payments</h3><p>Connect your own Stripe or Square account.</p></div>
                <div className="bt-flow" aria-hidden="true"><MoneyFlow /></div>
              </article>
              <article className="bt bt-orders rv">
                <div className="bt-tx"><h3>Order management</h3><p>Every order numbered, searchable and exportable.</p></div>
                <ul className="bt-list" aria-hidden="true"><li><b>QTG-1043</b>Lena Ortiz</li><li><b>QTG-1044</b>Sam Lee</li><li><b>QTG-1045</b>Ada Byron</li></ul>
              </article>
            </div>
            <div className="hf-more rv">
              <h3 className="hf-more-h">The full toolkit</h3>
              <HowItWorks />
            </div>
          </div>
        </section>

        {/* 6 · Form builder experience */}
        <section id="samples" className="hb6" aria-labelledby="hm-ex">
          <div className="hm-in">
            <div className="hb6-top">
              <div className="hb6-head rv">
                <h2 id="hm-ex" className="hm-h2">More Than a Form. <em>Your Brand. Your Experience.</em></h2>
                <p className="hm-sub">Create beautifully branded digital experiences with custom artwork, seasonal themes and fully personalised form journeys. From the first impression to the final confirmation, every page is yours to design.</p>
                <ul className="hb6-points">
                  <li><b>Three pages, designed your way.</b> A cover, the form itself and a confirmation page.</li>
                  <li><b>Your artwork anywhere.</b> On the cover, beside the heading, between questions and on every choice.</li>
                  <li><b>Themes for every occasion.</b> Holiday scenes, animated backgrounds and textures.</li>
                </ul>
                <Link href="/signup" className="hb hb-primary hb-lg">Explore the Form Builder <Arrow /></Link>
                <p className="hb6-note">The brands below are fictional samples, built with the same tools you get.</p>
              </div>
              <div className="rv"><FormShowcase samples={SHOWCASE.map((x) => ({ key: x.key, business: x.business, label: x.label, kind: x.kind, shows: x.shows, swatch: x.swatch, pages: x.pages }))} /></div>
            </div>

            <div className="hx">
              <article className="hx-art rv">
                <div className="hx-tx">
                  <h3>Your artwork, everywhere</h3>
                  <p>Upload your own graphics into different parts of your form: a full cover, a logo by the heading, artwork between questions and a picture on every choice.</p>
                </div>
                <div className="hx-phone" aria-hidden="true">
                  <div className="hx-slot hx-s1"><Image src="/samples/5a3b1e00-0000-4000-8000-00000000a001/wedding-cover.webp" alt="" width={1200} height={760} unoptimized /><em>Cover</em></div>
                  <div className="hx-slot hx-s2"><Image src="/samples/5a3b1e00-0000-4000-8000-00000000a001/wedding-sprig.webp" alt="" width={640} height={220} unoptimized /><em>Heading</em></div>
                  <div className="hx-lines"><i /><i /><i /></div>
                  <div className="hx-slot hx-s3"><Image src="/samples/5a3b1e00-0000-4000-8000-00000000a001/wedding-garland.webp" alt="" width={1400} height={260} unoptimized /><em>Between questions</em></div>
                  <div className="hx-opts">
                    {["holiday-bauble", "holiday-stocking", "holiday-mug"].map((f) => <span key={f}><Image src={`/samples/5a3b1e00-0000-4000-8000-00000000a001/${f}.webp`} alt="" width={400} height={400} unoptimized /></span>)}
                    <em>On each choice</em>
                  </div>
                </div>
              </article>
              <article className="hx-season rv">
                <div className="hx-tx">
                  <h3>Seasonal themes</h3>
                  <p>Match the season, occasion or event with holiday scenes, animated backgrounds, colours and fonts. Pick one to see the same form change.</p>
                </div>
                <SeasonPreview seasons={SEASON_KEYS.map((k) => ({ key: k, label: SEASONS[k].label, accent: SEASONS[k].theme.accent }))} />
              </article>
              <article className="hx-three rv">
                <div className="hx-tx">
                  <h3>A three-page experience</h3>
                  <p>Design the cover, the main form and the confirmation page, so the journey feels like your brand from the first tap to the last.</p>
                </div>
                <ol className="hx-pages" aria-label="The three pages">
                  <li className="hx-p1"><span className="hx-pg"><i className="hx-env" /><b /></span><em>Cover</em></li>
                  <li className="hx-p2"><span className="hx-pg"><b /><i /><i /><i /><u /></span><em>Form</em></li>
                  <li className="hx-p3"><span className="hx-pg"><s /><b /><i /></span><em>Thank you</em></li>
                </ol>
              </article>
              <article className="hx-brand rv">
                <div className="hx-tx">
                  <h3>Complete brand control</h3>
                  <p>Your colours, typography, imagery, textures and corner shapes, plus styling for every button, field and heading.</p>
                </div>
                <div className="hx-kit" aria-hidden="true">
                  <div className="hx-pal">{["#0E1B3D", "#19B5A5", "#FF7A59", "#F3E6CC", "#C9A45C", "#E0218A"].map((c) => <i key={c} style={{ background: c }} />)}</div>
                  <div className="hx-type"><span className="hx-t1">Aa</span><span className="hx-t2">Aa</span><span className="hx-t3">Aa</span><span className="hx-t4">Aa</span></div>
                  <div className="hx-shapes"><i className="sq" /><i className="sl" /><i className="ro" /><i className="pi" /></div>
                  <div className="hx-btns"><span className="b1">Place order</span><span className="b2">Send my reply</span><span className="b3">Get passes</span></div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 7 · Production management */}
        <section className="hp" aria-labelledby="hm-prod">
          <div className="hm-in hp-in">
            <div className="hp-copy rv">
              <h2 id="hm-prod" className="hm-h2">Orders move. You stay in control.</h2>
              <p className="hm-sub">Every order lands on your production board in the order it came in. Drag it through your own stages, set due dates and assign your team. When it reaches a stage you choose, the customer gets a text.</p>
              <ul className="hm-ticks"><li>Your own stages, colours and order</li><li>Due dates, priorities and assignees</li><li>Overdue and due-today at a glance</li></ul>
              <Link href="/products/live-orders" className="hb hb-secondary">Explore Live Orders <Arrow /></Link>
            </div>
            <div className="hp-demo rv" aria-hidden="true">
              <div className="hp-board">
                {[["New order", "#7B8194"], ["In production", "#3559E8"], ["Quality check", "#C9A24A"], ["Ready", "#1D7A50"]].map(([n, c]) => (
                  <div key={n} className="hp-lane" style={{ ["--c" as string]: c }}><small>{n}</small></div>
                ))}
                <div className="hp-card hp-card-move"><b>QTG-1043</b><span>Lena Ortiz</span><em>Hoodie · M × 2</em></div>
                <div className="hp-card hp-c2"><b>QTG-1044</b><span>Sam Lee</span><em>Cap</em></div>
                <div className="hp-card hp-c3"><b>QTG-1041</b><span>Ada Byron</span><em>Apron</em></div>
                <div className="hp-sms">Text sent: &ldquo;Your order is ready&rdquo;</div>
              </div>
            </div>
          </div>
        </section>

        {/* 8 · Event day */}
        <section className="he" aria-labelledby="hm-ev">
          <div className="hm-in">
            <div className="hs-head rv">
              <h2 id="hm-ev" className="hm-h2">Built for the busiest hour of your event</h2>
              <p className="hm-sub">Everything you need at the stand, in one place.</p>
            </div>
            <div className="he-grid">
              <Image className="he-shot rv" src="/home/pickup.webp" alt="The pickup screen: a search for 100 finds two orders, each with a Mark collected button." width={980} height={470} sizes="(max-width: 900px) 92vw, 620px" />
              <ul className="he-tools">
                {[["lookup", "Order lookup", "Search by number, name or the last 4 digits of a phone."], ["qr", "QR code ordering", "Print the code. Customers order from their own phone."], ["tickets", "Print order tickets", "One ticket per order, ready to pin to the work."], ["labels", "Print labels", "Labels for bags and boxes, with the order number."], ["summary", "Daily summary", "What's open, due and finished today."], ["export", "Export orders", "Download every order as a spreadsheet file."]].map(([k, t, d]) => (
                  <li key={k} className={`he-tool he-${k} rv`}><span className="he-ic" aria-hidden="true" /><b>{t}</b><span>{d}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 9 · Guests and communication */}
        <section id="invitations" className="hg" aria-labelledby="hm-inv">
          <div className="hm-in hg-in">
            <div className="hg-art rv">
              <div className="hg-orbit" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} style={{ ["--a" as string]: `${i * 45}deg` }} />)}</div>
              <Image className="hg-env" src="/home/envelope.webp" alt="A sealed ivory envelope with a gold seal." width={558} height={372} sizes="(max-width: 900px) 60vw, 360px" />
              <Image className="hg-card" src="/home/invite_open.webp" alt="The opened invitation: “You're invited!” in gold script with an Accept your invitation button." width={616} height={423} sizes="(max-width: 900px) 70vw, 380px" />
            </div>
            <div className="hg-copy rv">
              <h2 id="hm-inv" className="hm-h2">Invitations they&apos;ll want to open</h2>
              <p className="hm-sub">Switch any form to RSVP. Guests reply yes, no or maybe, with how many they&apos;re bringing, and can open a sealed envelope that reveals your invitation.</p>
              <ul className="hm-ticks">
                <li>Personal invitations by email, with each guest&apos;s own link</li>
                <li>Plus-ones, capacity and a waitlist</li>
                <li>Confirmation and reminder emails with calendar links</li>
                <li>Printable guest list and door check-in</li>
              </ul>
              <div className="hs-more"><Link href="/products/digital-invitations" className="hb hb-secondary">Explore Digital Invitations <Arrow /></Link><Link href="/demo/invitation" className="hb hb-secondary">Open the demo invitation</Link></div>
            </div>
          </div>
        </section>

        {/* 10 · Payments */}
        <section id="tickets" className="hpay" aria-labelledby="hm-pay">
          <div className="hm-in hpay-in">
            <div className="hpay-copy rv">
              <h2 id="hm-pay" className="hm-h2">Get paid your way</h2>
              <p className="hm-sub">Sell tickets and take pre-paid orders through your own Stripe or Square account. Buyers pay you directly, and payouts go straight to your bank.</p>
              <ul className="hm-ticks">
                <li>Ticket types with their own prices, limits and sales end dates</li>
                <li>Prices shown with all fees included</li>
                <li>Refunds and disputes handled in your own account</li>
              </ul>
              <Link href="/products/event-ticketing" className="hb hb-secondary">Explore Event Ticketing <Arrow /></Link>
              <p className="hpay-fine">QueuedToGo adds a small booking fee to each paid order, from {feeRange} depending on your plan. You choose whether guests pay it or you do. Stripe&apos;s or Square&apos;s own card fees also apply.</p>
            </div>
            <div className="hpay-art rv" aria-hidden="true">
              <div className="hpay-card"><b>Friday Night Live</b><span>General admission × 2</span><strong>$51.00</strong><em>Pay $51.00</em></div>
              <MoneyFlow />
              <div className="hpay-labels"><span>Buyer</span><span>Your account</span><span>Your bank</span></div>
            </div>
          </div>
        </section>

        {/* 11 · Use cases */}
        <section id="solutions" className="hu" aria-labelledby="hm-use">
          <div className="hm-in">
            <div className="hs-head rv">
              <h2 id="hm-use" className="hm-h2">Made for people who run events</h2>
            </div>
            <ul className="hu-grid">
              {USES.map((u) => (
                <li key={u.k} className={`hu-card hu-${u.k} rv`}><span className="hu-art" aria-hidden="true" /><h3><Link href={u.href} className="hu-link">{u.t}</Link></h3><p>{u.d}</p></li>
              ))}
            </ul>
          </div>
        </section>

        {/* 12 · Pricing */}
        <section id="pricing" className="hpr" aria-labelledby="hm-price">
          <div className="hm-in">
            <div className="hs-head hs-center rv">
              <h2 id="hm-price" className="hm-h2">Simple pricing</h2>
              <p className="hm-sub">Build and test your forms for free. Go live with a monthly plan, or pay once for a single event. Change or cancel any time.</p>
            </div>
            <div className="rv"><PricingPlans /></div>
            <p className="hpr-more rv"><Link href="/pricing" className="hb hb-secondary">View Pricing <Arrow /></Link></p>
            <div className="hpr-passes rv" aria-labelledby="hm-pass-h">
              <div><span className="pr-kind">One-time payment per event</span><h3 id="hm-pass-h">Just one event? Get a single-event pass</h3><p>Pay once for one form: orders, tickets or RSVPs. It isn&apos;t a subscription and never renews. It includes the sealed envelope and every design, and lasts until 30 days after your event.</p></div>
              <ul>
                {PASS_ORDER.map((t) => (
                  <li key={t}><b>${PASSES[t].price}</b><span>{PASSES[t].name}<em>{PASSES[t].guests}</em></span><small>One time · {PASSES[t].texts.toLocaleString("en-US")} texts included</small></li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="hq" aria-labelledby="hm-faq">
          <div className="hm-in hq-in">
            <h2 id="hm-faq" className="hm-h2 rv">Questions</h2>
            <div className="rv">{FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
          </div>
        </section>

        {/* 13 · Final call to action */}
        <section className="hz" aria-labelledby="hm-end">
          <div className="hz-orbit" aria-hidden="true"><i /><i /><i /><b /></div>
          <div className="hm-in hz-in rv">
            <h2 id="hm-end">Your next event deserves a better way to work.</h2>
            <p>Start your first event tonight. No credit card required.</p>
            <div className="hh-cta hz-cta">
              <Link href="/signup" className="hb hb-primary hb-lg">Start Your First Event <Arrow /></Link>
              <Link href="/demos" className="hb hb-glass hb-lg">Explore Live Demos</Link>
            </div>
          </div>
        </section>
    </MarketingShell>
  );
}
