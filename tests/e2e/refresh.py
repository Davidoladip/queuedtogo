"""Refreshing a page keeps you where you were: the builder's tab, selected element, preview page and device;
the board's filters and search; the guest list's search and filter; the pickup search. Back still leaves the
page in one step (the address is replaced, not pushed).

  QTG_DEV_HARNESS=1 npm run build && QTG_DEV_HARNESS=1 npm start
  python3 tests/e2e/refresh.py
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
    pg = b.new_page(viewport={"width": 1440, "height": 950})
    pg.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(status=200, content_type="text/css", body=""))
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))

    # Builder
    pg.goto(BASE + "/dev/forms"); pg.goto(BASE + "/dev/builder")
    hist0 = pg.evaluate("history.length")
    pg.get_by_role("tab", name="Design").click()
    # (The harness's sample questions get new ids on every load, so use the form title, whose id is fixed.
    # Real forms keep their question ids, so questions and options reopen the same way.)
    pg.locator('.b-frame [data-sid="__title"]').click(); pg.wait_for_timeout(300)
    pg.get_by_role("button", name="Thank-you screen").click()
    pg.get_by_role("button", name="Phone").click(); pg.wait_for_timeout(300)
    url = pg.url
    check("the builder keeps its view in the address", "tab=design" in url and "el=" in url and "page=thanks" in url and "device=phone" in url, url)
    check("... without adding Back steps", pg.evaluate("history.length") == hist0)
    pg.reload(); pg.wait_for_selector(".b-frame")
    check("after a refresh the Design tab is still open", pg.get_by_role("tab", name="Design").get_attribute("aria-selected") == "true")
    check("... with the same element selected", pg.locator(".dsec", has_text="Element ID").count() == 1 and "__title" in pg.locator(".dsec", has_text="Element ID").inner_text())
    check("... the thank-you screen still previewed", pg.get_by_role("button", name="Thank-you screen").get_attribute("aria-pressed") == "true" and pg.locator(".b-frame .qf-done").count() == 1)
    check("... on the phone preview", pg.get_by_role("button", name="Phone").get_attribute("aria-pressed") == "true")
    pg.go_back(); pg.wait_for_timeout(500)
    check("Back leaves the builder in one step", "/dev/forms" in pg.url, pg.url)
    pg.goto(BASE + "/dev/builder?tab=design&el=not-a-real-element&page=nonsense")
    check("a stale link opens safely (unknown element ignored)", pg.get_by_role("tab", name="Design").get_attribute("aria-selected") == "true" and pg.locator(".dsec", has_text="Element ID").count() == 0)
    pg.goto(BASE + "/dev/builder")
    check("the builder normally opens on Questions", pg.get_by_role("tab", name="Questions").get_attribute("aria-selected") == "true" and "tab=" not in pg.url)

    # Board
    pg.goto(BASE + "/dev/board")
    pg.get_by_label("Search jobs").fill("1001"); pg.get_by_label("Show jobs for").select_option("none"); pg.wait_for_timeout(300)
    check("the board keeps its filters in the address", "q=1001" in pg.url and "who=none" in pg.url, pg.url)
    pg.reload(); pg.wait_for_selector(".board")
    check("after a refresh the board's search and filter are kept", pg.get_by_label("Search jobs").input_value() == "1001" and pg.get_by_label("Show jobs for").input_value() == "none")
    pg.get_by_label("Show jobs for").select_option("all"); pg.get_by_label("Search jobs").fill(""); pg.wait_for_timeout(300)
    check("clearing filters tidies the address", "q=" not in pg.url and "who=" not in pg.url, pg.url)

    # Guests
    pg.goto(BASE + "/dev/guests")
    pg.locator(".qg-search").fill("Ava"); pg.get_by_label("Show", exact=True).select_option("yes"); pg.wait_for_timeout(300)
    pg.reload(); pg.wait_for_selector(".qg-search")
    check("after a refresh the guest search and filter are kept", pg.locator(".qg-search").input_value() == "Ava" and pg.get_by_label("Show", exact=True).input_value() == "yes", pg.url)

    # Pickup
    pg.goto(BASE + "/dev/event/pickup")
    pg.locator(".qe-search").fill("Lena"); pg.wait_for_timeout(300)
    pg.reload(); pg.wait_for_selector(".qe-search")
    check("after a refresh the pickup search is kept", pg.locator(".qe-search").input_value() == "Lena")
    check("no page errors", not errors, errors[:3])
    b.close()

print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
