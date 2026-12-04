"""Browser tests for the Today home.

  QTG_DEV_HARNESS=1 npm run build && QTG_DEV_HARNESS=1 npm start
  python3 tests/e2e/today.py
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
    pg = b.new_page(viewport={"width": 1366, "height": 900})
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(BASE + "/dev/today")
    h1 = pg.get_by_role("heading", level=1)
    check("greets the person by name", h1.inner_text().endswith(", David") and h1.inner_text().split(",")[0] in ("Good morning", "Good afternoon", "Good evening", "Working late"), h1.inner_text())
    check("the main action is a new form", pg.get_by_role("link", name="New form").get_attribute("href") == "/w/threadtogo/forms/new")
    mt = pg.locator(".td-metrics .metric")
    check("shows the figures that matter", mt.count() == 5 and [t.split("\n")[-1] for t in mt.all_inner_texts()] == ["Open jobs", "Due today", "Overdue", "New this week", "Guests coming"], mt.all_inner_texts())
    check("each figure leads somewhere", all(mt.nth(i).get_attribute("href") for i in range(mt.count())))
    check("overdue stands out", "alert" in (pg.locator(".td-metrics .metric", has_text="Overdue").get_attribute("class") or ""))
    attn = pg.get_by_role("region", name="Needs you") if pg.get_by_role("region", name="Needs you").count() else pg.locator(".td-attn")
    items = pg.locator(".td-a")
    check("lists what needs attention, most urgent first", items.count() == 4 and "past due" in items.first.inner_text() and "due today" in items.nth(1).inner_text(), items.all_inner_texts())
    check("each one has its action", all(items.nth(i).get_by_role("link").count() == 1 for i in range(items.count())))
    flow = pg.locator(".td-flow")
    check("the production flow names every stage and its count", "New order: 2" in flow.get_attribute("aria-label") and flow.locator("li").count() == 5, flow.get_attribute("aria-label"))
    check("stages with work stand out", flow.locator("li.has").count() == 2)
    check("late jobs are listed with their order number", pg.locator(".td-job .stub").first.inner_text().startswith("QTG-"))
    ev = pg.locator(".td-ev")
    check("upcoming events, soonest first, with their counts", ev.count() == 3 and "Food Fest" in ev.first.inner_text() and "4 coming" in ev.nth(1).inner_text(), ev.all_inner_texts())
    feed = pg.locator(".td-feed-i")
    check("the newest submissions come first with how long ago", feed.count() == 5 and "4 min ago" in feed.first.inner_text())
    pg.screenshot(path="/tmp/today.png", full_page=True)

    pg.goto(BASE + "/dev/today?first=1&plan=none")
    steps = pg.locator(".td-steps li")
    check("a new business gets the four steps to go live", steps.count() == 4 and pg.get_by_role("link", name="Choose a template").count() == 1)
    check("... and no empty figures", pg.locator(".td-metrics").count() == 0 and pg.get_by_role("link", name="Open board").count() == 0)

    m = b.new_page(viewport={"width": 390, "height": 800})
    m.goto(BASE + "/dev/today")
    check("fits a phone", m.evaluate("document.documentElement.scrollWidth") <= 390)
    check("the phone hides the duplicate board button", not m.locator(".mast-act").get_by_role("link", name="Open board").is_visible())
    m.screenshot(path="/tmp/today-m.png", full_page=True)
    check("no page errors", not errors, errors)
    b.close()

print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
