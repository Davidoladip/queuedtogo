import { PASSES, PASS_ORDER, PLANS } from "@/lib/plans";
import { PLATFORM_FEE_RATE } from "@/lib/payments";

const pct = (r: number) => `${+(r * 100).toFixed(1)}%`;

/** Homepage questions; also published as FAQPage structured data, so the two can never disagree. */
export const FAQ: { q: string; a: string }[] = [
  { q: "Do my customers need to download an app?", a: "No. They scan the QR code at your table (or tap a link) and fill in the form in their phone's browser. Updates arrive as ordinary texts or emails." },
  { q: "Is there a free plan or a free trial?", a: `No, but building is free. Create an account, pick a template, design your form and test it as a guest would, without paying or adding a card. When you're ready to share it, choose a plan (from $${PLANS.starter.price} a month) or buy an event pass for that one event.` },
  { q: "What counts as a reply?", a: `Each order or RSVP someone sends you. ${PLANS.starter.name} includes ${PLANS.starter.limits.monthly_replies} a month; ${PLANS.pro.name} and ${PLANS.events.name} have no limit. A form with an event pass has its own allowance, set by the pass you choose.` },
  { q: "Which plans include texts?", a: `${PLANS.pro.name} includes ${PLANS.pro.limits.monthly_texts?.toLocaleString("en-US")} texts a month and ${PLANS.events.name} ${PLANS.events.limits.monthly_texts?.toLocaleString("en-US")}, and every event pass includes texts for that event (${PASSES["100"].texts} to ${PASSES.unlimited.texts.toLocaleString("en-US")}). Email updates are always unlimited. Customers only get texts if they tick the box agreeing to them, and they can reply STOP at any time.` },
  { q: "Can I change plans or cancel?", a: "Yes, any time, from the Billing page. If you cancel, you keep your plan until the end of the period you've paid for. Your forms and orders stay put, ready for when you come back." },
  { q: "Can I sell tickets to a paid event?", a: `Yes. Add a Tickets question with your ticket types, prices and how many of each you have. Guests pay by card through your own Stripe or Square account, so the money goes straight to you. QueuedToGo adds a booking fee to each paid order (${pct(PLATFORM_FEE_RATE.none)} with an event pass, ${pct(PLATFORM_FEE_RATE.starter)} on ${PLANS.starter.name}, down to ${pct(PLATFORM_FEE_RATE.events)} on ${PLANS.events.name}), which you can pass on to guests or cover yourself.` },
  { q: "What's an event pass?", a: `A one-time payment for one event's form (orders, tickets or RSVPs), for hosts who don't need a monthly plan. Choose the ${PASS_ORDER.map((t) => `${PASSES[t].name} ($${PASSES[t].price}, ${PASSES[t].guests.toLowerCase()})`).join(", ").replace(/, ([^,]*)$/, " or $1")}. Each includes texts and the sealed envelope opening, and lasts until 30 days after your event. You pay once; it never renews and isn't a subscription.` },
  { q: "Can my team use it too?", a: `Yes. Invite people by email and choose what they can do. Owners and admins manage settings and billing; members work on orders. ${PLANS.starter.name} includes ${PLANS.starter.limits.members} people, ${PLANS.pro.name} ${PLANS.pro.limits.members} and ${PLANS.events.name} ${PLANS.events.limits.members}.` },
];
