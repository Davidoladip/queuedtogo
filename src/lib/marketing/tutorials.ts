/**
 * Step-by-step guides. Screen and button names match the app (checked when written): the side menu (Forms,
 * Submissions, Production board, Event day, Guests, Get paid, Billing, Settings), the builder's Questions, Design and
 * Settings tabs, and Settings → Business & team | Messages. Update these when the app's labels change.
 */
export type Tutorial = { id: string; title: string; summary: string; product: "Live Orders" | "Event Ticketing" | "Digital Invitations" | "Everything"; steps: string[]; tip?: string; demo?: { href: string; label: string } };

export const TUTORIALS: Tutorial[] = [
  {
    id: "qr-ordering", title: "Take QR code orders at a pop-up", product: "Live Orders",
    summary: "Customers order from their own phone and every order lands on your board.",
    steps: [
      "Under Forms, create a new form and pick an order template such as Market stall or Food truck.",
      "On the Questions tab, set up your menu or products as choice questions, with sizes or colours if you need them.",
      "Publish the form, then open its Settings tab and download the QR code.",
      "Print the QR code for your table, menu board or stand.",
      "As orders arrive, they appear under Submissions and as numbered cards on the Production board.",
    ],
    tip: "Taking payment up front? Connect Stripe or Square on the Get paid page before you publish.",
    demo: { href: "/demo/template/food-truck", label: "Try the food truck template" },
  },
  {
    id: "personalization", title: "Collect personalization with a live preview", product: "Live Orders",
    summary: "Show each guest their name on the item as they type, and get files for your machine.",
    steps: [
      "Add a short answer question for the name or initials, and set a letter limit that fits the item.",
      "Turn on \u201cLive preview on a mock-up\u201d for that question and upload a photo of each item (or one photo for all).",
      "Draw the lettering area on each photo, and choose the font and thread colour, or let a question decide them.",
      "Publish. Guests now see their personalization on the item as they type.",
      "Open an order on the Production board to download its lettering as SVG, DST, PES or JEF.",
    ],
    tip: "Stitch files are created automatically, so test-sew one before a big run.",
    demo: { href: "/demo/sample/holiday?view=form", label: "Try the live name preview" },
  },
  {
    id: "texts", title: "Send automatic order updates", product: "Live Orders",
    summary: "Customers hear from you the moment their order moves.",
    steps: [
      "Go to Settings, then Messages.",
      "Choose which stages send an update, for example New order, In production and Ready for collection.",
      "Edit each message's wording. {name}, {order} and {link} fill in for each customer.",
      "Move an order to that stage on the Production board, and the update goes out by text or email.",
    ],
    tip: "Customers only get texts if they tick the box agreeing to them, and can reply STOP at any time. Email updates always work.",
  },
  {
    id: "tickets", title: "Sell tickets with Stripe or Square", product: "Event Ticketing",
    summary: "Ticket types with prices, limits and sales end dates, paid to your own account.",
    steps: [
      "On the Get paid page, connect your Stripe or Square account.",
      "Create a form from a ticket template such as Concert night or Workshop or class.",
      "In its Tickets question, add each ticket type with its price (0 for free), how many you have and when sales end.",
      "Choose whether guests pay the booking fee or you do, then publish.",
      "Buyers pay by card; each sale appears under Submissions with its order number.",
    ],
    demo: { href: "/demo/sample/festival", label: "Try the festival sample" },
  },
  {
    id: "invitations", title: "Send invitations and track RSVPs", product: "Digital Invitations",
    summary: "Personal invitations, replies with plus-ones, a waitlist and reminders.",
    steps: [
      "Create a form from an RSVP template such as Wedding or Birthday party.",
      "On the Design tab, add your artwork. In the Settings tab, turn on \u201cStart in a sealed envelope\u201d if you'd like guests to open one.",
      "In the same Settings tab, set a capacity, turn on \u201cWhen it's full, keep a waitlist\u201d and \u201cEmail a reminder the day before\u201d.",
      "Publish, then send personal invitations from Guests, under Invitations, or share the link or QR code.",
      "Watch replies, plus-ones and the waitlist on the Guests page.",
    ],
    demo: { href: "/demo/invitation", label: "Open the demo invitation" },
  },
  {
    id: "door", title: "Check guests in at the door", product: "Digital Invitations",
    summary: "From a printed list or straight from your phone.",
    steps: [
      "Open Guests and choose the event's form.",
      "Search for a guest by name, then check them in. The count of who's arrived updates as you go.",
      "Prefer paper? Use Print list on the same page.",
      "For ticket buyers, use Event day to find anyone by name, order number or the last four digits of their phone.",
    ],
  },
  {
    id: "print", title: "Print order tickets and labels", product: "Everything",
    summary: "A 4\u00d76 ticket per order to pin to the work, or labels for bags and boxes.",
    steps: [
      "For one order: open Submissions and press Print on its row. A small window opens with the print dialog.",
      "For many: go to Event day, then Print, and choose tickets or labels.",
      "In the print dialog, set the paper size to 4\u00d76 in for a label printer, and the scale to 100%.",
    ],
    tip: "Labels print on standard Letter label sheets; tickets print one per 4\u00d76 label.",
  },
];
