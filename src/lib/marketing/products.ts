import type { NavIcon } from "@/lib/site-nav";

/**
 * The three product pages. Every feature listed here exists in QueuedToGo today (checked against the code when
 * written); keep it that way: a planned feature belongs in docs/ROADMAP, not on a product page.
 */
export type Feature = { title: string; desc: string; icon?: NavIcon };
export type Shot = { src: string; alt: string; w: number; h: number };
export type Demo = { href: string; label: string; note: string; shot: Shot };
export type ProductPage = {
  slug: string; icon: NavIcon; name: string; title: string; description: string;
  headline: string; lede: string; demo: Demo; extraDemos: { href: string; label: string }[];
  features: Feature[]; flow: { title: string; text: string }[]; templateGroup: "orders" | "tickets" | "rsvp"; solutions: string[];
};

export const PRODUCT_PAGES: ProductPage[] = [
  {
    slug: "live-orders", icon: "orders", name: "QueuedToGo Orders",
    title: "Live Orders: QR code ordering, production board and pickup texts",
    description: "Take orders from a QR code, collect personalization details, run production on a board and text customers when their order is ready for pickup.",
    headline: "Turn every order into a seamless experience.",
    lede: "From QR code ordering to live production tracking and automated pickup notifications, QueuedToGo helps you manage every step of the ordering process.",
    demo: { href: "/demo", label: "Try the live order demo", note: "A fictional holiday pop-up. Nothing you type is saved.", shot: { src: "/site/orders-form.webp", alt: "A holiday order form on a phone: keepsake choices with artwork, a name field and colour swatches.", w: 1200, h: 900 } },
    extraDemos: [{ href: "/demo/sample/holiday?view=form", label: "Live name preview" }, { href: "/demo/track", label: "Order tracking page" }],
    features: [
      { title: "QR code ordering", desc: "Print a QR code for your table or stand. Customers order from their own phone, with no app to download.", icon: "orders" },
      { title: "Custom order forms", desc: "Choice buttons, sizes, colour swatches and file uploads, styled with your artwork, colours and fonts.", icon: "spark" },
      { title: "Personalization fields", desc: "Names and initials with letter limits and a live preview on the item. Embroiderers get stitch-ready SVG, DST, PES and JEF files.", icon: "stitch" },
      { title: "Production board", desc: "Every order becomes a card. Move it through your own stages, with due dates, priorities and assignees.", icon: "briefcase" },
      { title: "Automated texts and email", desc: "Customers hear when their order reaches a stage you choose. They opt in to texts and can reply STOP any time.", icon: "mail" },
      { title: "Order status tracking", desc: "Each customer gets a tracking link that shows where their order is, so fewer people ask at the stand.", icon: "info" },
      { title: "Pickup management", desc: "Find any order by number, name or the last four digits of a phone, then mark it collected.", icon: "tent" },
      { title: "Team collaboration", desc: "Invite your team and choose what each person can do: owners and admins manage settings, members work on orders.", icon: "calendar" },
      { title: "Payment integrations", desc: "Take pre-paid orders through your own Stripe or Square account, with payouts straight to your bank.", icon: "tickets" },
    ],
    flow: [
      { title: "Customer scans", text: "They open your form from the QR code and place their order." },
      { title: "Order lands on your board", text: "Numbered and in the order it came in, with every detail they entered." },
      { title: "Your team makes it", text: "Move the card through your stages: in production, quality check, ready." },
      { title: "Customer gets a text", text: "\u201cYour order is ready\u201d goes out the moment it reaches that stage." },
      { title: "Quick pickup", text: "Look the order up by number or name and hand it over." },
    ],
    templateGroup: "orders", solutions: ["/solutions/live-personalization", "/solutions/pop-up-vendors", "/solutions/brand-activations"],
  },
  {
    slug: "event-ticketing", icon: "tickets", name: "QueuedToGo Tickets",
    title: "Event Ticketing: sell tickets, manage registrations and check guests in",
    description: "Sell paid or free tickets with your own Stripe or Square account, collect attendee details, send confirmations and find any buyer at the door.",
    headline: "Make every event easy to attend.",
    lede: "Sell tickets, manage registrations and keep your attendees organized with a streamlined event ticketing experience.",
    demo: { href: "/demo/sample/festival", label: "Try the ticketing demo", note: "A fictional summer festival with ticket types and merch. Nothing is charged.", shot: { src: "/site/tickets-form.webp", alt: "A summer festival form on a phone: ticket types with prices and quantities, and a merch section.", w: 1200, h: 900 } },
    extraDemos: [{ href: "/demo/sample/corporate", label: "Corporate summit registration" }, { href: "/demo/template/concert-night", label: "Concert night template" }],
    features: [
      { title: "Ticket types", desc: "General admission, VIP, early bird: each with its own price, how many you have, a per-order limit and a sales end date.", icon: "tickets" },
      { title: "Paid and free tickets", desc: "Charge for some ticket types and make others free, on the same form.", icon: "spark" },
      { title: "Registration management", desc: "Ask attendees anything you need, from session picks to dietary needs and sizes.", icon: "briefcase" },
      { title: "Attendee information", desc: "Every registration in one searchable list, ready to export as a spreadsheet.", icon: "info" },
      { title: "Payments to your account", desc: "Buyers pay by card through your own Stripe or Square account. Prices are shown with all fees included.", icon: "orders" },
      { title: "Ticket confirmation", desc: "Buyers see an order number straight away, then get a confirmation by text or email with a link to their order.", icon: "mail" },
      { title: "Check-in at the door", desc: "Find any buyer in seconds by name, order number or the last four digits of their phone.", icon: "tent" },
      { title: "Attendee tracking", desc: "A daily summary counts what's been sold. Print tickets and labels, or export everyone to a spreadsheet.", icon: "calendar" },
    ],
    flow: [
      { title: "Set up your tickets", text: "Add ticket types, prices, limits and when sales end." },
      { title: "Share the link", text: "Post it, send it or print the QR code." },
      { title: "Buyers pay you", text: "Card payments go to your own Stripe or Square account." },
      { title: "They get confirmed", text: "An order number on screen, then a text or email." },
      { title: "Welcome them in", text: "Look buyers up at the door in seconds." },
    ],
    templateGroup: "tickets", solutions: ["/solutions/event-organizers", "/solutions/corporate-events", "/solutions/brand-activations"],
  },
  {
    slug: "digital-invitations", icon: "invites", name: "QueuedToGo Invites",
    title: "Digital Invitations: branded invitations, RSVPs, plus-ones and waitlists",
    description: "Send branded digital invitations with a sealed envelope opening, track RSVPs with plus-ones, a waitlist and reminders, and check guests in at the door.",
    headline: "Invitations that do more than invite.",
    lede: "Create beautiful digital invitations, manage RSVPs and stay connected with your guests from the first invitation to the final celebration.",
    demo: { href: "/demo/invitation", label: "Open the demo invitation", note: "A fictional wedding invitation with a sealed envelope. Your reply isn't sent.", shot: { src: "/home/invite_open.webp", alt: "The opened invitation: \u201cYou're invited!\u201d in gold script with an Accept your invitation button.", w: 616, h: 423 } },
    extraDemos: [{ href: "/demo/sample/wedding", label: "Luxury wedding sample" }, { href: "/demo/template/birthday", label: "Birthday party template" }],
    features: [
      { title: "Custom invitation designs", desc: "A sealed envelope that guests open, foil headings, your artwork and seasonal themes.", icon: "spark" },
      { title: "Digital invitation sharing", desc: "Share one link or QR code, or send personal invitations by email, each with the guest's own link.", icon: "invites" },
      { title: "Guest management", desc: "Everyone who replied in one list, with a printable version for the door.", icon: "calendar" },
      { title: "RSVP tracking", desc: "Guests reply yes, no or maybe, and you see who's coming at a glance.", icon: "info" },
      { title: "Plus-ones", desc: "Guests say how many people they're bringing, so your numbers are real.", icon: "rings" },
      { title: "Capacity and waitlists", desc: "Set a limit. Once it's full, new replies join a waitlist.", icon: "briefcase" },
      { title: "Automated reminders", desc: "Reminder emails go out before the event, with a link to add it to their calendar.", icon: "mail" },
      { title: "Door check-in", desc: "Check guests in from the list as they arrive.", icon: "tent" },
    ],
    flow: [
      { title: "Design your invitation", text: "Pick a template, add your artwork and the sealed envelope." },
      { title: "Send it", text: "A link, a QR code or personal emails." },
      { title: "Guests reply", text: "Yes, no or maybe, with how many they're bringing." },
      { title: "Stay in touch", text: "Confirmations and reminders with calendar links." },
      { title: "Greet them at the door", text: "Check guests in from the list." },
    ],
    templateGroup: "rsvp", solutions: ["/solutions/weddings", "/solutions/event-organizers", "/solutions/corporate-events"],
  },
];

export const productBySlug = (slug: string) => PRODUCT_PAGES.find((p) => p.slug === slug) ?? null;
