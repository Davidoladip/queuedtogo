import { describe, expect, it } from "vitest";
import { canEmail, inviteState, inviteUrl, parseGuestLines, personalize } from "./invitations";
import { invitationEmail } from "./email";
import { templateByKey } from "./templates";

describe("pasted guest lists", () => {
  it("reads name, email and places in any order, with commas or tabs", () => {
    const { guests, errors } = parseGuestLines("Ada and James Okafor, ADA@example.com, 2\nAunt Bisi\tbisi@example.com\nTunde Bakare, 3\n\n  Kemi  ", 1);
    expect(errors).toEqual([]);
    expect(guests).toEqual([
      { name: "Ada and James Okafor", email: "ada@example.com", party: 2 },
      { name: "Aunt Bisi", email: "bisi@example.com", party: 1 },
      { name: "Tunde Bakare", email: null, party: 3 },
      { name: "Kemi", email: null, party: 1 },
    ]);
  });
  it("explains lines it can't read", () => {
    expect(parseGuestLines("ada@example.com").errors[0]).toMatch(/Line 1: start with the guest's name/);
    expect(parseGuestLines("Ada, maybe").errors[0]).toMatch(/isn't an email address or a number/);
    expect(parseGuestLines("Ada, 0").errors[0]).toMatch(/between 1 and 20/);
    expect(parseGuestLines(Array.from({ length: 501 }, (_, i) => `G${i}`).join("\n")).errors[0]).toMatch(/up to 500/);
  });
});

describe("one guest's invitation", () => {
  const wedding = () => templateByKey("wedding")!.build();
  it("puts their name on the envelope, caps their places and fills in their name and email", () => {
    const f = wedding();
    const rsvp = f.fields.find((q) => q.type === "rsvp")!;
    rsvp.config.partyMax = 6;
    const { form, invitee } = personalize(f, { name: "Ada & James", email: "ada@example.com", party_max: 2 });
    expect(form.settings.cover.envelope.front).toBe("Ada & James");
    expect(form.fields.find((q) => q.type === "rsvp")!.config.partyMax).toBe(2);
    expect(invitee.greeting).toBe("Dear Ada & James, we've saved 2 places for you.");
    expect(Object.values(invitee.prefill)).toContain("Ada & James");
    expect(Object.values(invitee.prefill)).toContain("ada@example.com");
    expect(rsvp.config.partyMax).toBe(6); // the original form is unchanged
  });
  it("never raises a form's own limit, and greets single guests simply", () => {
    const f = wedding();
    f.fields.find((q) => q.type === "rsvp")!.config.partyMax = 1;
    const { form, invitee } = personalize(f, { name: "Bisi", email: null, party_max: 4 });
    expect(form.fields.find((q) => q.type === "rsvp")!.config.partyMax).toBe(1);
    expect(invitee.greeting).toBe("Dear Bisi,");
  });
  it("has a status, a link and email rules", () => {
    expect(inviteState({ sent_at: null, opened_at: null, rsvp: null })).toBe("draft");
    expect(inviteState({ sent_at: "x", opened_at: null, rsvp: null })).toBe("sent");
    expect(inviteState({ sent_at: "x", opened_at: "y", rsvp: null })).toBe("opened");
    expect(inviteState({ sent_at: null, opened_at: null, rsvp: { status: "yes", party_size: 2, waitlisted: true } })).toBe("waitlist");
    expect(inviteState({ sent_at: null, opened_at: null, rsvp: { status: "no", party_size: 0, waitlisted: false } })).toBe("no");
    expect(inviteUrl("https://q.co", "biz", "party", "a".repeat(64))).toBe(`https://q.co/f/biz/party?i=${"a".repeat(64)}`);
    const base = { email: "a@b.co", email_opt_out: false, send_count: 0, last_sent_at: null, rsvp: null };
    expect(canEmail(base).ok).toBe(true);
    expect(canEmail({ ...base, email: null })).toEqual({ ok: false, why: "No email address" });
    expect(canEmail({ ...base, email_opt_out: true }).ok).toBe(false);
    expect(canEmail({ ...base, send_count: 5 }).ok).toBe(false);
    expect(canEmail({ ...base, last_sent_at: new Date(Date.now() - 3600_000).toISOString() }).ok).toBe(false);
    expect(canEmail({ ...base, last_sent_at: new Date(Date.now() - 13 * 3600_000).toISOString() }).ok).toBe(true);
  });
});

describe("invitation email", () => {
  const v = { business: "Funmi & Co", guestName: "Ada <b>", eventTitle: "Golden Party", when: "Sat, Dec 20, 7:00 PM", venue: "The Grand Hall", seats: 2, note: "Can't wait!", url: "https://q.co/f/a/b?i=x", stopUrl: "https://q.co/i/x/stop", replyTo: "hi@funmi.co", reminder: false };
  it("is personal, safe and always has a way to stop", () => {
    const m = invitationEmail(v);
    expect(m.subject).toBe("Funmi & Co invites you to Golden Party");
    expect(m.html).toContain("Dear Ada &lt;b&gt;,");
    expect(m.html).not.toContain("<b>,");
    expect(m.html).toContain("Open my invitation");
    expect(m.html).toContain("Places for you");
    expect(m.html).toContain("Don't email me about this event</a>");
    expect(m.text).toContain("Can't wait!");
    expect(m.text).toContain("Don't email me about this event: https://q.co/i/x/stop");
  });
  it("has reminder wording", () => {
    const m = invitationEmail({ ...v, reminder: true, note: null });
    expect(m.subject).toBe("Reminder: please reply to Golden Party");
    expect(m.html).toContain("Reply now");
  });
});
