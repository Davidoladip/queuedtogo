import type { NavIcon } from "@/lib/site-nav";
import type { Demo, Feature } from "./products";

/**
 * The six solution pages. As with products: only what QueuedToGo does today. Problems are described in general
 * terms (no invented quotes, numbers or customers).
 */
export type SolutionPage = {
  slug: string; icon: NavIcon; name: string; title: string; description: string;
  headline: string; lede: string;
  challenges: { t: string; d: string }[];
  solves: { t: string; d: string }[];
  products: ("live-orders" | "event-ticketing" | "digital-invitations")[];
  features: Feature[];
  demo: Demo;
  flow: { title: string; text: string }[];
  cta: string;
};

export const SOLUTION_PAGES: SolutionPage[] = [
  {
    slug: "live-personalization", icon: "stitch", name: "Live Personalization Businesses",
    title: "For live embroidery, printing and engraving businesses",
    description: "Collect personalization details from a QR code, preview names on the item, make orders in sequence with stitch-ready files and text customers when they're ready for pickup.",
    headline: "Keep every stitch, print and personalized order moving.",
    lede: "Manage customer orders, collect personalization details, organize production and notify customers when their items are ready for pickup.",
    challenges: [
      { t: "Lines at the stand", d: "Writing names down by hand slows every order while the queue grows." },
      { t: "Spelling and colour mistakes", d: "A misheard name or the wrong thread colour means making the item twice." },
      { t: "Losing track of what's next", d: "Paper slips get shuffled, and orders are made out of turn." },
      { t: "\u201cIs mine ready yet?\u201d", d: "Guests crowd the stand asking, which slows your makers even more." },
    ],
    solves: [
      { t: "Guests type their own details", d: "They order from a QR code, with letter limits and a live preview of their name on the item." },
      { t: "Every order, in order", d: "Orders land on your production board numbered and in sequence." },
      { t: "Files ready for the machine", d: "Download each order's lettering as SVG, DST, PES or JEF from the board." },
      { t: "A text when it's ready", d: "Customers leave the stand and come back when their phone tells them." },
    ],
    products: ["live-orders", "event-ticketing"],
    features: [
      { title: "Live name preview", desc: "Guests see their personalization on the item as they type, in the font and thread colour they chose.", icon: "stitch" },
      { title: "Stitch-ready files", desc: "SVG, DST, PES and JEF lettering for every order. Test-sew before a big run.", icon: "book" },
      { title: "Letter limits", desc: "Cap names and initials to what fits the item.", icon: "info" },
      { title: "Production board", desc: "Your own stages, from new order to ready for pickup.", icon: "briefcase" },
      { title: "Pickup texts", desc: "Automatic updates by text or email as orders move.", icon: "mail" },
      { title: "4\u00d76 order tickets", desc: "Print a ticket per order to pin to the work.", icon: "tickets" },
    ],
    demo: { href: "/demo/sample/holiday?view=form", label: "Try the live personalization demo", note: "Northlight Makers is a fictional brand. Type a name to see it on the keepsake.", shot: { src: "/site/personalization-form.webp", alt: "A holiday order form: a knit stocking is picked and the name Lena appears on it in gold script as it's typed.", w: 1200, h: 900 } },
    flow: [
      { title: "Guest scans the QR code", text: "They pick an item, type their name and choose a colour." },
      { title: "They see it before you make it", text: "A live preview catches spelling mistakes early." },
      { title: "You make it in order", text: "The board shows what's next, with the lettering file ready." },
      { title: "A text says it's ready", text: "Guests come back only when it's done." },
      { title: "Fast handover", text: "Look the order up by number or name." },
    ],
    cta: "Bring order to your next activation.",
  },
  {
    slug: "brand-activations", icon: "spark", name: "Brand Activation Agencies",
    title: "For brand activation agencies",
    description: "Give every activation a form in the client's brand, a production line behind it and updates that send themselves, with an export for the recap.",
    headline: "Branded experiences that run smoothly on the day.",
    lede: "Give every activation a form that looks like your client's brand, a production line behind it and updates that go out on their own.",
    challenges: [
      { t: "Every client wants their own look", d: "Generic forms undo the brand work behind the activation." },
      { t: "New crews at every event", d: "On-site staff need a process they can learn in minutes." },
      { t: "Paper and spreadsheets on the day", d: "Orders and guest details end up in too many places." },
      { t: "Clients want a recap", d: "Pulling numbers together after the event takes days." },
    ],
    solves: [
      { t: "The client's brand, everywhere", d: "Their colours, fonts, artwork, cover page and seasonal themes on every form." },
      { t: "A workspace per client", d: "Keep each client's forms and orders separate, and switch between them." },
      { t: "Simple roles for crews", d: "Invite staff as members to work orders, while admins keep the settings." },
      { t: "Numbers for the recap", d: "A daily summary and a spreadsheet export of every order." },
    ],
    products: ["live-orders", "event-ticketing", "digital-invitations"],
    features: [
      { title: "Complete brand control", desc: "Colours, typography, imagery and button styles.", icon: "spark" },
      { title: "Three designed pages", desc: "A cover, the form and a branded confirmation page.", icon: "invites" },
      { title: "QR code at the stand", desc: "Guests take part from their own phone.", icon: "orders" },
      { title: "Production board", desc: "Every guest's request, in the order it came in.", icon: "briefcase" },
      { title: "Team roles", desc: "Owners, admins and members.", icon: "calendar" },
      { title: "Export and summary", desc: "Every order as a spreadsheet for the client recap.", icon: "book" },
    ],
    demo: { href: "/demo/sample/printing", label: "Try the live printing sample", note: "Inkrush Studio is a fictional brand built with QueuedToGo.", shot: { src: "/site/activation-form.webp", alt: "A bold live printing activation form on a phone, with artwork on every choice and ink colour swatches.", w: 1200, h: 900 } },
    flow: [
      { title: "Brand the form", text: "Start from a template and apply the client's look." },
      { title: "Brief the crew", text: "Invite staff to the client's workspace." },
      { title: "Guests take part", text: "They scan, choose and submit at the stand." },
      { title: "Make and hand over", text: "Work the board; guests get a text when it's ready." },
      { title: "Send the recap", text: "Export every order for the client." },
    ],
    cta: "Make your next activation the easiest one yet.",
  },
  {
    slug: "corporate-events", icon: "briefcase", name: "Corporate Event Planners",
    title: "For corporate event planners",
    description: "Branded registration with session picks, capacity and waitlists, confirmation and reminder emails with calendar links, and door check-in.",
    headline: "Registrations, sessions and guest lists without the spreadsheet chaos.",
    lede: "Collect registrations with session picks, keep one list of who's coming and check people in at the door.",
    challenges: [
      { t: "Registrations everywhere", d: "Replies arrive by email, chat and spreadsheet, and never quite match." },
      { t: "Headcounts that keep changing", d: "Catering and room sizes depend on numbers you can't trust." },
      { t: "Capacity limits", d: "Popular sessions fill up, and you find out too late." },
      { t: "Queues at the door", d: "Finding names on a printed list slows the welcome." },
    ],
    solves: [
      { t: "One branded registration form", d: "The company's logo and colours, with session picks and any question you need." },
      { t: "One live list", d: "Everyone who replied, with their answers, always up to date." },
      { t: "Capacity and a waitlist", d: "Set a limit; once it's full, new replies join the waitlist." },
      { t: "A faster welcome", d: "Check guests in from the list, or find anyone by name in seconds." },
    ],
    products: ["digital-invitations", "event-ticketing"],
    features: [
      { title: "Side-by-side layout", desc: "A polished registration page with the company's logo and stage artwork.", icon: "spark" },
      { title: "Session picks", desc: "Choice questions for sessions, workshops or meals.", icon: "calendar" },
      { title: "Confirmations and reminders", desc: "Emails with a link to add the event to their calendar.", icon: "mail" },
      { title: "Capacity and waitlist", desc: "Never over-book a room again.", icon: "info" },
      { title: "Door check-in", desc: "Check guests in from the list as they arrive.", icon: "tent" },
      { title: "Paid tickets if you need them", desc: "Sell tickets through your own Stripe or Square account.", icon: "tickets" },
    ],
    demo: { href: "/demo/sample/corporate", label: "Try the corporate summit sample", note: "Meridian Collective is a fictional company built with QueuedToGo.", shot: { src: "/site/corporate-form.webp", alt: "A corporate summit registration page with a logo, stage artwork and session picks.", w: 1200, h: 900 } },
    flow: [
      { title: "Build the registration", text: "Use the company's logo, colours and your questions." },
      { title: "Invite attendees", text: "Share a link, or send personal invitations by email." },
      { title: "Watch replies come in", text: "One list, with capacity and a waitlist." },
      { title: "Remind them", text: "Reminder emails with calendar links." },
      { title: "Check them in", text: "Welcome guests from the list at the door." },
    ],
    cta: "Plan your next corporate event in one place.",
  },
  {
    slug: "pop-up-vendors", icon: "tent", name: "Pop-up Vendors",
    title: "For pop-up vendors, market stalls and food trucks",
    description: "QR code ordering for pop-ups: customers order and pay from their phone, orders arrive on your board in sequence and a text calls them back for pickup.",
    headline: "A QR code on the table. Orders on your board. Pickup by number.",
    lede: "Take orders without a line, make them in order and call customers back with a text instead of a shout.",
    challenges: [
      { t: "Lines at the busiest hour", d: "Taking each order by hand caps how many you can serve." },
      { t: "Scribbled tickets", d: "Hard-to-read notes lead to wrong orders and remakes." },
      { t: "Customers hovering", d: "A crowd around the table makes it hard to work." },
      { t: "Payments slow the line", d: "Taking money while making orders splits your attention." },
    ],
    solves: [
      { t: "Customers order themselves", d: "They scan the QR code and order from their own phone." },
      { t: "Paid before you make it", d: "Pre-paid orders through your own Stripe or Square account." },
      { t: "A clear queue", d: "Every order on the board, numbered, in the order it came in." },
      { t: "No more crowding", d: "A text tells each customer when theirs is ready." },
    ],
    products: ["live-orders"],
    features: [
      { title: "QR code ordering", desc: "Print it once; use it all day.", icon: "orders" },
      { title: "Pre-paid orders", desc: "Payouts go straight to your bank.", icon: "tickets" },
      { title: "Production board", desc: "New, making, ready: your own stages.", icon: "briefcase" },
      { title: "Pickup lookup", desc: "Search by number, name or the last four digits of a phone.", icon: "tent" },
      { title: "Tickets and labels", desc: "Print a 4\u00d76 ticket or a label for every bag.", icon: "book" },
      { title: "Daily summary", desc: "What's open, due and finished today, plus an export.", icon: "calendar" },
    ],
    demo: { href: "/demo/template/food-truck", label: "Try the food truck template", note: "A working starter template. Nothing you type is saved.", shot: { src: "/site/popup-form.webp", alt: "A food truck order form on a phone with menu choices and quantities.", w: 1200, h: 900 } },
    flow: [
      { title: "Put out the QR code", text: "On the table, the menu board or the truck." },
      { title: "Customers order and pay", text: "From their own phone, while they wait." },
      { title: "You make orders in turn", text: "Straight from your board." },
      { title: "A text calls them back", text: "\u201cYour order is ready.\u201d" },
      { title: "Pickup by number", text: "Find it, hand it over, mark it collected." },
    ],
    cta: "Shorten your line at the next market.",
  },
  {
    slug: "weddings", icon: "rings", name: "Wedding Planners",
    title: "For wedding and private event planners",
    description: "Digital wedding invitations with a sealed envelope, RSVPs with plus-ones and meal choices, capacity and waitlists, reminders and a door list.",
    headline: "From the invitation to the last dance, every guest accounted for.",
    lede: "Send invitations guests love to open, collect RSVPs with plus-ones and meal choices, and hand the venue a door list.",
    challenges: [
      { t: "Chasing RSVPs", d: "Replies trickle in by text, email and word of mouth." },
      { t: "Plus-one guesswork", d: "You don't know how many people are really coming." },
      { t: "Meal choices in spreadsheets", d: "Dietary needs and menu picks get lost between lists." },
      { t: "Last-minute changes", d: "Updating the venue and caterer becomes a job of its own." },
    ],
    solves: [
      { t: "Invitations worth opening", d: "A sealed envelope, foil headings and the couple's own artwork." },
      { t: "Each guest's own link", d: "Send personal invitations by email, or share one link or QR code." },
      { t: "Real numbers", d: "Guests reply yes, no or maybe, with how many they're bringing." },
      { t: "Everything in one list", d: "Meal choices, dietary needs and a printable door list." },
    ],
    products: ["digital-invitations"],
    features: [
      { title: "Sealed envelope opening", desc: "Guests open the envelope to reveal the invitation.", icon: "invites" },
      { title: "RSVP with plus-ones", desc: "Yes, no or maybe, and how many are coming.", icon: "rings" },
      { title: "Meal and dietary questions", desc: "Ask anything the caterer needs.", icon: "faq" },
      { title: "Capacity and waitlist", desc: "Stay within the venue's limit.", icon: "info" },
      { title: "Reminders", desc: "Emails before the day, with a calendar link.", icon: "mail" },
      { title: "Door list and check-in", desc: "Print it for the venue, or check guests in on a phone.", icon: "tent" },
    ],
    demo: { href: "/demo/invitation", label: "Open the demo invitation", note: "A fictional wedding. Your reply isn't sent.", shot: { src: "/home/invite_open.webp", alt: "The opened invitation: \u201cYou're invited!\u201d in gold script with an Accept your invitation button.", w: 616, h: 423 } },
    flow: [
      { title: "Design the invitation", text: "Pick a template and add the couple's artwork." },
      { title: "Send it", text: "Personal emails, a link or a QR code on the save-the-date." },
      { title: "Guests reply", text: "With plus-ones and meal choices." },
      { title: "Remind the stragglers", text: "Reminder emails go out before the day." },
      { title: "Greet them at the door", text: "Check guests in from the list." },
    ],
    cta: "Make the guest list the easy part.",
  },
  {
    slug: "event-organizers", icon: "calendar", name: "Event Organizers",
    title: "For event organizers",
    description: "Sell tickets, collect RSVPs and take orders at the event from one workspace, with payments to your own account, door lookup and automatic updates.",
    headline: "Tickets, guests and orders for every kind of event.",
    lede: "Sell tickets, collect RSVPs and take orders at the event, all from one workspace.",
    challenges: [
      { t: "A different tool for everything", d: "Tickets, RSVPs and merch live in separate apps that don't talk." },
      { t: "Reconciling payments", d: "Matching money to orders takes hours after the event." },
      { t: "Bottlenecks at the door", d: "Finding each guest slows the line." },
      { t: "Keeping attendees informed", d: "Updates go out by hand, if at all." },
    ],
    solves: [
      { t: "One workspace", d: "Ticket sales, RSVPs and on-site orders side by side." },
      { t: "Paid to your own account", d: "Stripe or Square, with every payment tied to its order." },
      { t: "Find anyone in seconds", d: "Search by name, order number or phone at the door." },
      { t: "Updates that send themselves", d: "Texts and emails as orders move." },
    ],
    products: ["event-ticketing", "digital-invitations", "live-orders"],
    features: [
      { title: "Ticket types and limits", desc: "Prices, quantities and sales end dates.", icon: "tickets" },
      { title: "Tickets and merch together", desc: "Sell both on the same form.", icon: "orders" },
      { title: "RSVPs and waitlists", desc: "For free events and guest lists.", icon: "invites" },
      { title: "Door lookup", desc: "Find any buyer or guest in seconds.", icon: "tent" },
      { title: "Automatic updates", desc: "Confirmation and status messages.", icon: "mail" },
      { title: "Export everything", desc: "Every order and reply as a spreadsheet.", icon: "book" },
    ],
    demo: { href: "/demo/sample/festival", label: "Try the summer festival sample", note: "Sunwave Collective is a fictional festival built with QueuedToGo.", shot: { src: "/site/tickets-form.webp", alt: "A summer festival form on a phone: ticket types with prices and quantities, and a merch section.", w: 1200, h: 900 } },
    flow: [
      { title: "Set up tickets and RSVPs", text: "One form, or one for each part of the event." },
      { title: "Share it", text: "Post the link, send it, or print the QR code." },
      { title: "Get paid", text: "Card payments go straight to your account." },
      { title: "Keep everyone informed", text: "Confirmations and updates go out on their own." },
      { title: "Run the door", text: "Find any guest in seconds." },
    ],
    cta: "Run your next event from one place.",
  },
];

export const solutionBySlug = (slug: string) => SOLUTION_PAGES.find((s) => s.slug === slug) ?? null;
