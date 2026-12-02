"""Browser tests for personal invitations and holiday artwork.

  QTG_DEV_HARNESS=1 npm run build && QTG_DEV_HARNESS=1 npm start
  python3 tests/e2e/invitations.py
"""
import os, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get("APP_URL", "http://localhost:3000")
results = []

def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  -> {detail}"), flush=True)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 900}, permissions=["clipboard-read", "clipboard-write"])
    pg = ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and "ERR_TUNNEL_CONNECTION_FAILED" not in m.text and errors.append(m.text))

    # ------------------------------------------------------------ the guest's invitation
    pg.goto(BASE + "/dev/invite")
    addr = pg.locator(".qf-env-addr")
    check("the envelope is addressed to the guest", addr.count() == 1 and addr.inner_text() == "Ada & James Okafor", addr.inner_text() if addr.count() else None)
    pg.locator(".qf-env-seal").click()
    pg.wait_for_timeout(2600)
    greet = pg.locator(".qf-greet").first
    check("the invitation greets them by name with their places", greet.count() == 1 and "Dear Ada & James Okafor, we've saved 2 places for you." in greet.inner_text())
    if pg.locator(".qf-cover-btn").count():
        pg.locator(".qf-cover-btn").first.click(); pg.wait_for_timeout(600)
    name_in = pg.get_by_label("Your name")
    check("the RSVP has their name filled in", name_in.count() >= 1 and name_in.first.input_value() == "Ada & James Okafor", name_in.first.input_value() if name_in.count() else None)
    em = pg.locator("input[type=email]")
    check("... and their email", em.count() >= 1 and em.first.input_value() == "ada@example.com")
    party = pg.locator("input[type=number]").first
    if party.count():
        mx = party.get_attribute("max")
        check("they can't choose more than their places", mx == "2", mx)

    # ------------------------------------------------------------ holiday artwork on an invitation
    pg.goto(BASE + "/dev/form?holiday=christmas")
    scene = pg.locator(".qf-scene")
    check("holiday artwork is drawn behind the form", scene.count() == 1 and scene.get_attribute("aria-hidden") == "true")
    top = pg.locator(".qf-scene-t").evaluate("e => getComputedStyle(e).backgroundImage")
    bot = pg.locator(".qf-scene-b").evaluate("e => getComputedStyle(e).backgroundImage")
    check("... with a top border and a bottom scene", "data:image/svg+xml" in top and "data:image/svg+xml" in bot)
    vh = pg.evaluate("innerHeight")
    bb = pg.locator(".qf-scene-b").bounding_box()
    check("the bottom scene sits at the bottom of the screen", abs((bb["y"] + bb["height"]) - vh) < 4 or bb["y"] + bb["height"] >= vh - 4, (bb, vh))
    box = pg.locator(".qf-card").bounding_box()
    on_card = pg.evaluate(f"document.elementFromPoint({box['x'] + 40}, {box['y'] + 30}).closest('.qf-card') !== null")
    check("the form card sits above the artwork", on_card)
    check("no sideways scrolling", pg.evaluate("document.documentElement.scrollWidth") <= 1280)

    # ------------------------------------------------------------ host: invitations page
    pg.goto(BASE + "/dev/invitations")
    stats = pg.locator(".inv-stats").inner_text()
    check("the summary counts invited, emailed, opened and replies", all(x in stats for x in ("5\nInvited", "3\nEmailed", "2\nOpened", "1\nGoing (2 people)", "1\nNot going")), stats)
    rows = pg.locator(".inv-table tbody tr")
    check("every guest is listed", rows.count() == 5)
    pills = pg.locator(".inv-pill").all_inner_texts()
    check("each guest shows where they are", pills == ["Going", "Opened", "Not sent", "Not sent", "Not going"], pills)
    check("places show how many are coming", "2 of 2" in rows.nth(0).inner_text())
    check("guests without an email say so", "No email" in rows.nth(2).inner_text())
    check("the email button counts guests not yet emailed (with an address)", "Email invitations to 1 guest not yet emailed" in pg.locator(".inv-send").inner_text())
    check("the reminder button counts who hasn't replied", "Remind 1 who haven't replied" in pg.locator(".inv-send").inner_text())
    pg.get_by_role("button", name="No reply yet").click()
    check("filter: no reply yet", pg.locator(".inv-table tbody tr").count() == 3)
    pg.get_by_role("button", name="Going", exact=True).click()
    check("filter: going", pg.locator(".inv-table tbody tr").count() == 1)
    pg.get_by_role("button", name="Everyone").click()
    pg.get_by_role("button", name="Copy link for Aunt Bisi").click()
    pg.wait_for_timeout(200)
    clip = pg.evaluate("navigator.clipboard.readText()")
    check("Copy link copies the guest's private link", clip == "https://queuedtogo.com/f/demo/golden?i=" + "2" * 64, clip)
    check("... and says so", pg.get_by_role("button", name="Copied link for Aunt Bisi").count() == 1)
    pg.get_by_role("button", name="Edit Tunde Bakare").click()
    check("Edit opens the guest's details", pg.locator(".inv-table form").count() == 1 and pg.locator(".inv-table form input").first.input_value() == "Tunde Bakare")
    pg.get_by_role("button", name="Cancel").click()
    pg.get_by_role("button", name="Paste a list of guests").click()
    check("guests can be pasted as a list", pg.locator(".inv-paste textarea").count() == 1)
    check("not invite-only by default, with a pointer to the setting", "Anyone with the form's link can reply" in pg.locator(".inv-access").inner_text())
    check("tabs switch between replies and invitations", pg.locator(".gt-tabs a[aria-current=page]").inner_text() == "Invitations")
    pg.screenshot(path="/tmp/inv-page.png", full_page=True)

    pg.goto(BASE + "/dev/invitations?only=1&email=off")
    check("invite-only events say so", "Invitation only." in pg.locator(".inv-access").inner_text())
    check("with email off, sending explains how to turn it on", "Turn it on in Notifications" in pg.locator(".inv-send").inner_text() and pg.get_by_role("button", name="Email invitations to 1 guest not yet emailed").is_disabled())

    pg.goto(BASE + "/dev/invitations?member=1")
    check("members can see guests and copy links, but not add, send, edit or remove", pg.locator(".inv-add").count() == 0 and pg.locator(".inv-send").count() == 0
          and pg.get_by_role("button", name="Edit Aunt Bisi").count() == 0 and pg.get_by_role("button", name="Copy link for Aunt Bisi").count() == 1)

    pg.goto(BASE + "/dev/invitations?empty=1")
    check("an empty list invites you to add guests", "No one invited yet. Add guests above." in pg.locator(".inv-list").inner_text())

    # phone layout
    m = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True); mp = m.new_page()
    mp.goto(BASE + "/dev/invitations"); mp.wait_for_timeout(300)
    check("the invitations page fits a phone", mp.evaluate("document.documentElement.scrollWidth") <= 390 + 1)
    mp.screenshot(path="/tmp/inv-phone.png", full_page=True)
    m.close()

    # the stop-emails page refuses made-up links
    r = pg.request.get(BASE + "/i/" + "f" * 64 + "/stop")
    check("a made-up stop link is a 404", r.status == 404, r.status)
    r = pg.request.get(BASE + "/i/nope/stop")
    check("a malformed stop link is a 404", r.status == 404, r.status)

    check("no browser errors", not errors, errors[:5])
    b.close()

passed = sum(results)
print(f"\n{passed}/{len(results)} passed")
sys.exit(0 if passed == len(results) else 1)
