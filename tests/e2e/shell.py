"""Browser tests for the workspace frame: sidebar, collapse, phone tab bar, business and account menus.

  QTG_DEV_HARNESS=1 npm run build && QTG_DEV_HARNESS=1 npm start
  python3 tests/e2e/shell.py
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
    ctx = b.new_context(viewport={"width": 1366, "height": 860})
    pg = ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(BASE + "/dev/board")
    nav = pg.get_by_role("navigation", name="Sections").first
    check("the sidebar lists the sections", nav.is_visible() and nav.get_by_role("link").count() == 9, nav.get_by_role("link").count())
    names = [l.inner_text().strip() for l in nav.get_by_role("link").all()]
    check("... in their groups, Settings last", names == ["Today", "Forms", "Submissions", "Production board", "Event day", "Guests", "Get paid", "Billing", "Settings"], names)
    check("Notifications and Tracking are no longer separate sections", "Notifications" not in names and "Tracking" not in names)
    cur = nav.locator("[aria-current=page]")
    check("the current section is marked", cur.count() == 1 and cur.inner_text().strip() == "Production board", cur.all_inner_texts())
    check("Today goes to the workspace home", nav.get_by_role("link", name="Today").get_attribute("href") == "/w/threadtogo")
    check("there's a skip link to the content", pg.locator("a.skip").get_attribute("href") == "#main" and pg.locator("main#main").count() == 1)

    # Collapse to icons, remembered across pages
    w0 = pg.locator(".side-rail").bounding_box()["width"]
    pg.get_by_role("button", name="Collapse sidebar").click(); pg.wait_for_timeout(350)
    w1 = pg.locator(".side-rail").bounding_box()["width"]
    check("the sidebar collapses to icons", w0 > 200 and w1 < 80, (w0, w1))
    check("... links keep their names for screen readers", nav.get_by_role("link", name="Guests").count() == 1)
    pg.goto(BASE + "/dev/guests"); pg.wait_for_timeout(300)
    check("... and stays collapsed on the next page", pg.locator(".app.side-min").count() == 1 and pg.get_by_role("button", name="Expand sidebar").count() == 1)
    pg.get_by_role("button", name="Expand sidebar").click(); pg.wait_for_timeout(350)
    check("it expands again", pg.locator(".side-rail").bounding_box()["width"] > 200)

    # Business switcher
    side = pg.locator(".side")
    side.locator("summary.org-btn").click()
    pop = side.locator(".org-pop")
    check("the business menu lists your businesses", pop.is_visible() and pop.get_by_role("link", name="Golden Hour Events").count() == 1)
    check("... marks the current one", pop.locator("[aria-current]").inner_text().strip().endswith("ThreadToGo"))
    check("... and offers a new business", pop.get_by_role("link", name="Create another business").get_attribute("href") == "/onboarding")
    side.locator("summary.org-btn").click()

    # Account menu
    side.locator("summary.user-btn").click()
    um = side.locator(".user-menu .menu-pop")
    check("the account menu opens with name and email", um.is_visible() and "david.oladipupo@example.com" in um.inner_text())
    bb, sb = um.bounding_box(), side.locator("summary.user-btn").bounding_box()
    check("... upward, inside the window", bb["y"] + bb["height"] <= sb["y"] + 1 and bb["y"] >= 0, (bb, sb))
    check("... with sign out", um.get_by_role("button", name="Sign out").count() == 1)
    check("initials show without a picture", side.locator(".user-btn .avatar .ini").get_attribute("data-i") == "DO")
    check("the account button is named for screen readers", side.get_by_role("group").count() >= 0 and "account menu" in side.locator("summary.user-btn").inner_text().lower() + side.locator("summary.user-btn .sr-only").inner_text().lower())

    # Phone
    m = b.new_context(viewport={"width": 390, "height": 800}, has_touch=True, is_mobile=True).new_page()
    m.goto(BASE + "/dev/board")
    check("phones hide the sidebar", not m.locator(".side").is_visible())
    bar = m.locator("nav.tabbar")
    check("phones get a bottom bar with four sections and More", bar.is_visible() and bar.get_by_role("link").count() == 4 and bar.get_by_role("button", name="More").count() == 1)
    check("... Board is current", bar.locator("[aria-current=page]").inner_text().strip() == "Board")
    bb = bar.bounding_box()
    check("... pinned to the bottom", abs(bb["y"] + bb["height"] - 800) < 2, bb)
    m.get_by_role("button", name="More").click()
    sheet = m.get_by_role("dialog", name="All sections")
    check("More opens every section", sheet.is_visible() and sheet.get_by_role("link").count() == 9)
    m.keyboard.press("Escape")
    check("... and closes with Escape", not sheet.is_visible())
    m.goto(BASE + "/dev/payments")
    check("a section under More marks More as current", m.locator("nav.tabbar [aria-current=page]").inner_text().strip() == "More")
    check("the phone top bar has the business and account", m.locator(".mtop .org-btn").is_visible() and m.locator(".mtop summary.user-btn").is_visible() and m.locator(".mtop summary.user-btn .sr-only").inner_text() == "Account menu")
    check("nothing overflows sideways on a phone", m.evaluate("document.documentElement.scrollWidth") <= 390)
    # The phone bar's logo arrow must paint: its gradient must not live in the hidden sidebar's logo.
    arrow_ok = m.evaluate("""() => {
      const svgs = [...document.querySelectorAll('svg.brand-mark')].filter(s => s.getBoundingClientRect().width > 0);
      if (!svgs.length) return 'no visible logo';
      for (const s of svgs) {
        const ref = s.querySelectorAll('path')[1].getAttribute('fill').match(/#([^)]+)/)[1];
        const g = document.getElementById(ref);
        if (!g || !s.contains(g)) return 'gradient not inside its own logo';
      }
      const ids = [...document.querySelectorAll('svg.brand-mark linearGradient')].map(g => g.id);
      return new Set(ids).size === ids.length ? 'ok' : 'duplicate gradient ids';
    }""")
    check("the phone bar logo's green arrow paints", arrow_ok == "ok", arrow_ok)
    last = m.locator("main").bounding_box()
    check("content clears the bottom bar", m.evaluate("getComputedStyle(document.querySelector('.app-main')).paddingBottom") not in ("0px", ""))

    check("no page errors", not errors, errors)
    b.close()

print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
