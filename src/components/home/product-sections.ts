import type { NavIcon } from "@/lib/site-nav";

/** The three product sections of the homepage, in page order. Their ids are the anchors the directory jumps to. */
export const PRODUCT_SECTIONS: { id: string; key: string; name: string; blurb: string; icon: NavIcon }[] = [
  { id: "live-event-management", key: "live", name: "Live Event Management", icon: "store",
    blurb: "Plan, coordinate, and manage live events with powerful tools designed to keep every detail in motion." },
  { id: "digital-invitations-rsvp", key: "invites", name: "Digital Invitations & RSVP", icon: "mail",
    blurb: "Create beautiful digital invitations, personalize every detail, and manage guest responses effortlessly." },
  { id: "event-ticketing", key: "tickets", name: "Event Ticketing", icon: "tickets",
    blurb: "Create ticketed events, sell tickets, manage registrations, and deliver seamless attendee experiences." },
];
