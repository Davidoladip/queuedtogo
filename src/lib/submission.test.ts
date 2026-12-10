import { describe, expect, it } from "vitest";
import { blankField, normalizeDesign, normalizeField, normalizeSettings, type FormModel } from "./design/engine";
import { SWATCH_DEFAULT, emptyMeta } from "./design/media";
import { checkSubmission, formatAnswer, sniffMatches, storedSummary, summaryLine, toE164, type Answer } from "./submission";

function form(): FormModel {
  const name = { ...blankField("short"), id: "name", label: "Your name", required: true };
  const phone = { ...blankField("phone"), id: "phone", required: true };
  const email = { ...blankField("email"), id: "email" };
  const item = { ...blankField("choice"), id: "item", label: "Item", options: ["T-shirt", "Hoodie"], required: true };
  item.config.optMeta = [emptyMeta(), { ...emptyMeta(), swatches: { ...structuredClone(SWATCH_DEFAULT), required: true } }];
  const extras = { ...blankField("multi"), id: "extras", label: "Extras", options: ["Gift wrap", "Rush"] };
  const sizes = { ...blankField("sizes"), id: "sizes", label: "Sizes", options: ["S", "M", "L"] };
  const event = { ...blankField("short"), id: "event", label: "Event", config: { locked: true, value: "Food Fest" } };
  const qty = { ...blankField("number"), id: "qty", label: "Quantity" };
  const file = { ...blankField("upload"), id: "file", label: "Logo" };
  return {
    id: "f", title: "Food Fest", slug: "food-fest", eventDate: null, venue: "", intro: "", thanks: "", submitLabel: "Go",
    settings: normalizeSettings({}), design: normalizeDesign({}),
    fields: [name, phone, email, item, extras, sizes, event, qty, file, blankField("submit")],
  };
}
function fd(entries: [string, string | File][]) {
  const f = new FormData();
  for (const [k, v] of entries) f.append(k, v);
  return f;
}
const good = (): [string, string | File][] => [
  ["name", " Lena Ortiz "], ["phone", "(555) 123-4567"], ["email", "Lena@Example.com"], ["item", "Hoodie"], ["item__o1__color", "Red (#C62828)"],
  ["extras", "Rush"], ["sizes", "2"], ["sizes", ""], ["sizes", "1"], ["event", "Hacked"], ["qty", "3"], ["__consent", "on"],
];

describe("phone numbers", () => {
  it("normalises US numbers to E.164 and rejects junk", () => {
    expect(toE164("(555) 123-4567")).toBe("+15551234567");
    expect(toE164("1 555 123 4567")).toBe("+15551234567");
    expect(toE164("+44 20 7946 0958")).toBe("+442079460958");
    expect(toE164("12")).toBeNull();
    expect(toE164("call me")).toBeNull();
  });
});

describe("checking a submission", () => {
  it("accepts good answers and builds the customer, title and summary", () => {
    const r = checkSubmission(form(), fd(good()));
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    expect(r.customer).toEqual({ name: "Lena Ortiz", email: "lena@example.com", phone: "+15551234567", channel: "sms" });
    expect(r.answers.item.optionColours).toEqual({ Hoodie: "Red (#C62828)" });
    expect(r.answers.sizes.value).toEqual({ S: 2, L: 1 });
    expect(r.answers.event.value).toBe("Food Fest");
    expect(r.consent).toBe(true);
    expect(r.title).toBe("Food Fest · Lena Ortiz");
    expect(r.summary).toBe("Item: Hoodie · Red (#C62828) · Extras: Rush · Sizes: S × 2, L × 1 · Event: Food Fest · Quantity: 3");
  });
  it("uses the locked answer from the form, not from the browser", () => {
    const r = checkSubmission(form(), fd(good()));
    expect(r.ok && r.answers.event.value).toBe("Food Fest");
  });
  it("requires answers and the option's colour", () => {
    const r = checkSubmission(form(), fd([["item", "Hoodie"]]));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.name).toBe("This is required.");
      expect(r.errors.phone).toBe("This is required.");
      expect(r.errors.item).toBe("Choose a colour for Hoodie.");
    }
  });
  it("rejects options, colours and values that aren't on the form", () => {
    const bad = good().map(([k, v]): [string, string | File] =>
      k === "item" ? [k, "Free car"] : k === "extras" ? [k, "<script>"] : k === "qty" ? [k, "lots"] : k === "email" ? [k, "nope"] : [k, v]);
    const r = checkSubmission(form(), fd(bad));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["email", "extras", "item", "qty"]);
    const c = checkSubmission(form(), fd(good().map(([k, v]): [string, string | File] => (k === "item__o1__color" ? [k, "Gold (#FFD700)"] : [k, v]))));
    expect(!c.ok && c.errors.item).toBe("Choose one of the colours shown.");
  });
  it("rejects too-long answers and bad sizes", () => {
    const r = checkSubmission(form(), fd([...good().filter(([k]) => k !== "name" && k !== "sizes"), ["name", "x".repeat(501)], ["sizes", "-1"]]));
    expect(!r.ok && r.errors.name).toBe("Keep this under 500 characters.");
    expect(!r.ok && r.errors.sizes).toBe("Enter whole numbers for each size.");
  });
  it("keeps to each answer's character limits", () => {
    const f = form();
    f.fields[0] = normalizeField({ ...f.fields[0], config: { maxChars: 10, minChars: 3 } })!;
    const with_ = (name: string) => checkSubmission(f, fd([...good().filter(([k]) => k !== "name"), ["name", name]]));
    expect(with_("Lena Ortiz").ok).toBe(true);
    expect(with_("Lena Ortiz!").ok === false && (with_("Lena Ortiz!") as { errors: Record<string, string> }).errors.name).toBe("Keep this to 10 characters or fewer.");
    expect((with_("Al") as { errors: Record<string, string> }).errors.name).toBe("Use at least 3 characters.");
    // An optional answer left empty is fine even with a minimum.
    f.fields[0].required = false;
    expect(with_("").ok).toBe(true);
  });
  it("ignores fields that aren't on the form and turns away the bot trap", () => {
    const r = checkSubmission(form(), fd([...good(), ["is_admin", "true"], ["price", "0"]]));
    expect(r.ok && Object.keys(r.answers)).not.toContain("is_admin");
    expect(checkSubmission(form(), fd([...good(), ["__hp", "buy now"]])).ok).toBe(false);
  });
  it("checks uploaded files", () => {
    const pdf = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 1, 2])], "logo.pdf", { type: "application/pdf" });
    const ok = checkSubmission(form(), fd([...good(), ["file", pdf]]));
    expect(ok.ok && ok.uploads.length).toBe(1);
    const exe = new File([new Uint8Array([0x4d, 0x5a])], "virus.exe", { type: "application/x-msdownload" });
    const bad = checkSubmission(form(), fd([...good(), ["file", exe]]));
    expect(!bad.ok && bad.errors.file).toBe("Upload a PNG, JPG, WebP or PDF file.");
  });
  it("only asks for consent when the form does", () => {
    const f = form();
    f.settings.notify.consent = false;
    const r = checkSubmission(f, fd(good()));
    expect(r.ok && r.consent).toBe(false);
  });
});

describe("a colour-swatch question", () => {
  const withColour = (required: boolean) => {
    const f = form();
    const colour = { ...blankField("colors"), id: "colour", label: "Colour", required };
    f.fields.splice(f.fields.length - 1, 0, normalizeField(colour)!);
    return f;
  };
  it("takes the colour picked as the answer, and puts it in the summary", () => {
    const r = checkSubmission(withColour(true), fd([...good(), ["colour", "White (#FFFFFF)"]]));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.answers.colour).toMatchObject({ type: "colors", label: "Colour", value: "White (#FFFFFF)" });
    expect(r.summary).toContain("Colour: White (#FFFFFF)");
  });
  it("is required when the question is, and only accepts colours on the form", () => {
    const missing = checkSubmission(withColour(true), fd(good()));
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.errors.colour).toBe("Choose a colour.");
    const fake = checkSubmission(withColour(false), fd([...good(), ["colour", "Gold (#FFD700)"]]));
    expect(fake.ok).toBe(false);
    if (!fake.ok) expect(fake.errors.colour).toBe("Choose one of the colours shown.");
    expect(checkSubmission(withColour(false), fd(good())).ok).toBe(true);
  });
});

describe("an icon choice question", () => {
  const withIcons = (multiple: boolean, required = true) => {
    const f = form();
    f.fields.splice(f.fields.length - 1, 0, normalizeField({ ...blankField("icons"), id: "vibe", label: "Vibe", required, config: { icons: ["love", "star", "kiss"], multiple } })!);
    return f;
  };
  it("takes one icon, or several when allowed", () => {
    const one = checkSubmission(withIcons(false), fd([...good(), ["vibe", "Star"]]));
    expect(one.ok && one.answers.vibe.value).toBe("Star");
    if (one.ok) expect(one.summary).toContain("Vibe: Star");
    const many = checkSubmission(withIcons(true), fd([...good(), ["vibe", "Love"], ["vibe", "Kiss"]]));
    expect(many.ok && many.answers.vibe.value).toEqual(["Love", "Kiss"]);
  });
  it("refuses icons that aren't on the form, two picks when only one is allowed, and none when required", () => {
    const bad = checkSubmission(withIcons(false), fd([...good(), ["vibe", "Rocket"]]));
    expect(!bad.ok && bad.errors.vibe).toBe("Choose from the icons shown.");
    const two = checkSubmission(withIcons(false), fd([...good(), ["vibe", "Love"], ["vibe", "Star"]]));
    expect(!two.ok && two.errors.vibe).toBe("Choose from the icons shown.");
    const none = checkSubmission(withIcons(true), fd(good()));
    expect(!none.ok && none.errors.vibe).toBe("Choose at least one.");
    expect(checkSubmission(withIcons(false, false), fd(good())).ok).toBe(true);
  });
});

describe("files and display", () => {
  it("checks file contents match the declared type", () => {
    expect(sniffMatches("image/png", new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(true);
    expect(sniffMatches("image/png", new Uint8Array([0x3c, 0x73, 0x76, 0x67]))).toBe(false);
    expect(sniffMatches("application/pdf", new Uint8Array([0x25, 0x50, 0x44, 0x46]))).toBe(true);
  });
  it("formats answers for people", () => {
    expect(formatAnswer({ label: "Sizes", type: "sizes", value: { S: 2 } })).toBe("S × 2");
    expect(formatAnswer({ label: "Logo", type: "upload", value: { file: "a.png", size: 1, type: "image/png" } })).toBe("File: a.png");
    expect(formatAnswer({ label: "Name", type: "short", value: "Lena", colour: "Black (#111111)" })).toBe("Lena · colour Black (#111111)");
  });
});

describe("order summary line", () => {
  const A = (label: string, type: string, value: Answer["value"]): Answer => ({ label, type, value });
  it("includes typed answers as well as choices, in order", () => {
    expect(summaryLine([
      ["f", A("Font", "choice", "ABC script")],
      ["p", A("Personalization", "short", "EAO")],
      ["i", A("Choose Icon", "icons", "Love")],
      ["c", A("Thread Color", "colors", "Red (#C62828)")],
    ])).toBe("Font: ABC script · Personalization: EAO · Choose Icon: Love · Thread Color: Red (#C62828)");
  });
  it("leaves out contact details, uploads, empty answers and the customer's name", () => {
    expect(summaryLine([
      ["n", A("Your name", "short", "Liz O")],
      ["e", A("Email", "email", "liz@example.com")],
      ["m", A("Mobile number", "phone", "+15551234567")],
      ["u", A("Artwork", "upload", { file: "logo.png" } as unknown as Answer["value"])],
      ["i", A("Choose Icon", "icons", null)],
      ["x", A("Notes", "long", "")],
      ["f", A("Font", "choice", "ABC serif")],
    ], new Set(["n"]))).toBe("Font: ABC serif");
  });
  it("shortens long typed answers", () => {
    const s = summaryLine([["l", A("Notes", "long", "word ".repeat(40))]]);
    expect(s.length).toBeLessThan(100);
    expect(s.endsWith("…")).toBe(true);
  });
});

describe("summary for saved submissions", () => {
  it("follows the form's order, leaves out the name, and works for older orders", () => {
    const answers: Record<string, Answer> = {
      icon: { label: "Choose Icon", type: "icons", value: "Star" },
      pers: { label: "Personalization", type: "short", value: "EAO" },
      thread: { label: "Thread Color", type: "colors", value: "Gold (#EFBF04)" },
      font: { label: "Font", type: "choice", value: "ABC" },
      email: { label: "Email", type: "email", value: null },
      name: { label: "Your name", type: "short", value: "Liz O" },
      phone: { label: "Mobile number", type: "phone", value: "+15555550100" },
    };
    const fields = ["name", "email", "phone", "pers", "font", "icon", "thread"].map((id, position) => ({ id, position }));
    expect(storedSummary(answers, fields)).toBe("Personalization: EAO · Font: ABC · Choose Icon: Star · Thread Color: Gold (#EFBF04)");
  });
  it("puts answers to deleted questions last", () => {
    const answers: Record<string, Answer> = { old: { label: "Old question", type: "short", value: "x" }, a: { label: "Size", type: "choice", value: "M" } };
    expect(storedSummary(answers, [{ id: "a", position: 0 }])).toBe("Size: M · Old question: x");
  });
});
