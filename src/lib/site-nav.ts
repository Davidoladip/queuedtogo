/** The public website's navigation: one list, used by the header, the footer, the sitemap and the link tests. */
import { storyReady } from "@/lib/marketing/story";

export type NavLink = { href: string; label: string; desc?: string; icon?: NavIcon };
export type NavIcon = "orders" | "tickets" | "invites" | "stitch" | "spark" | "briefcase" | "tent" | "rings" | "calendar" | "help" | "rocket" | "book" | "faq" | "info" | "mail" | "store";

export const PRODUCTS: NavLink[] = [
  { href: "/products/live-orders", label: "Live Orders", desc: "Manage live ordering, production and fulfillment.", icon: "orders" },
  { href: "/products/event-ticketing", label: "Event Ticketing", desc: "Sell tickets, manage registrations and coordinate admission.", icon: "tickets" },
  { href: "/products/digital-invitations", label: "Digital Invitations", desc: "Create branded invitations and manage guest responses.", icon: "invites" },
];

export const SOLUTIONS: NavLink[] = [
  { href: "/solutions/live-personalization", label: "Live Personalization Businesses", desc: "Embroidery, printing and engraving, made on the spot.", icon: "stitch" },
  { href: "/solutions/brand-activations", label: "Brand Activation Agencies", desc: "Branded experiences that run smoothly on the day.", icon: "spark" },
  { href: "/solutions/corporate-events", label: "Corporate Event Planners", desc: "Registration, sessions and guest lists in one place.", icon: "briefcase" },
  { href: "/solutions/pop-up-vendors", label: "Pop-up Vendors", desc: "A QR code on the table and pickup by order number.", icon: "tent" },
  { href: "/solutions/weddings", label: "Wedding Planners", desc: "Invitations, RSVPs, plus-ones and a door list.", icon: "rings" },
  { href: "/solutions/event-organizers", label: "Event Organizers", desc: "Tickets, guests and updates for every kind of event.", icon: "calendar" },
];

export const RESOURCES: NavLink[] = [
  { href: "/help", label: "Help Center", desc: "Guides for every part of QueuedToGo.", icon: "help" },
  { href: "/getting-started", label: "Getting Started", desc: "Your first form, live in five steps.", icon: "rocket" },
  { href: "/tutorials", label: "Tutorials", desc: "Step-by-step how-tos for common jobs.", icon: "book" },
  { href: "/faq", label: "Frequently Asked Questions", desc: "Plans, texts, payments and more.", icon: "faq" },
];

/** Our Story joins the menu only once its text is written (src/lib/marketing/story.ts). */
const STORY_LINK: NavLink[] = storyReady() ? [{ href: "/about/story", label: "Our Story", desc: "How QueuedToGo started.", icon: "book" }] : [];
export const ABOUT: NavLink[] = [
  { href: "/about", label: "About QueuedToGo", desc: "What we make and who we make it for.", icon: "info" },
  ...STORY_LINK,
  { href: "/contact", label: "Contact", desc: "Questions, help and partnerships.", icon: "mail" },
];

/** Top-level links that aren't menus. */
export const TEMPLATES_LINK: NavLink = { href: "/templates", label: "Templates" };
export const DEMOS_LINK: NavLink = { href: "/demos", label: "Demos" };
export const PRICING_LINK: NavLink = { href: "/pricing", label: "Pricing" };

export const SIGNUP = "/signup";
export const LOGIN = "/login";

/** Footer columns, in order (the brief's names, shortened where the footer has less room). */
export const FOOTER: { title: string; links: NavLink[] }[] = [
  { title: "Products", links: PRODUCTS.map(({ href, label }) => ({ href, label })) },
  {
    title: "Solutions",
    links: [
      { href: "/solutions/live-personalization", label: "Live Personalization" },
      { href: "/solutions/brand-activations", label: "Brand Activations" },
      { href: "/solutions/corporate-events", label: "Corporate Events" },
      { href: "/solutions/pop-up-vendors", label: "Pop-up Vendors" },
      { href: "/solutions/weddings", label: "Weddings" },
      { href: "/solutions/event-organizers", label: "Event Organizers" },
    ],
  },
  {
    title: "Resources",
    links: [TEMPLATES_LINK, DEMOS_LINK, { href: "/help", label: "Help Center" }, { href: "/tutorials", label: "Tutorials" }, { href: "/faq", label: "FAQs" }],
  },
  { title: "Company", links: [{ href: "/about", label: "About Us" }, ...STORY_LINK.map(({ href, label }) => ({ href, label })), { href: "/contact", label: "Contact" }, PRICING_LINK] },
  { title: "Legal", links: [{ href: "/privacy", label: "Privacy Policy" }, { href: "/terms-of-service", label: "Terms of Service" }, { href: "/terms", label: "Texting Terms" }] },
];

/** Every public marketing page, for the sitemap and the link checker. */
export const MARKETING_PAGES = [
  "/",
  ...PRODUCTS.map((l) => l.href),
  ...SOLUTIONS.map((l) => l.href),
  ...RESOURCES.map((l) => l.href),
  ...ABOUT.map((l) => l.href),
  TEMPLATES_LINK.href,
  DEMOS_LINK.href,
  PRICING_LINK.href,
];
