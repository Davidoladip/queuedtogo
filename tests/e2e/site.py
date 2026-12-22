"""Browser tests for the marketing site: navigation, product, solution and resource pages (signed out).
  npm run build && npm start
  python3 tests/e2e/site.py
"""
import os, re, sys
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

BASE = os.environ.get("APP_URL", "http://localhost:3000")
results = []

def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  -> {detail}"), flush=True)

PAGES = {
    "/": "Every event.",
    "/products/live-orders": "Turn every order into a seamless experience.",
    "/products/event-ticketing": None,
    "/products/digital-invitations": None,
    "/solutions/live-personalization": None,
    "/solutions/brand-activations": None,
    "/solutions/corporate-events": None,
    "/solutions/pop-up-vendors": None,
    "/solutions/weddings": None,
    "/solutions/event-organizers": None,
    "/templates": "Start from a template, make it yours.",
    "/demos": None,
    "/pricing": "Simple pricing for every kind of event.",
    "/help": None, "/getting-started": None, "/tutorials": None, "/faq": None,
    "/about": None, "/about/story": "Born from Courage. Built for Excellence.", "/contact": None,
}

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1440, "height": 900})
    pg = ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(f"{pg.url}: {e}"))
    pg.on("console", lambda m: m.type == "error" and "fonts.googleapis" not in m.text and "Failed to load resource" not in m.text and errors.append(f"{pg.url}: {m.text}"))

    # Every page: loads, one h1, its own title and description, the shared header and footer, no sideways scroll
    links, titles, descs = set(), {}, {}
    for path, h1 in PAGES.items():
        r = pg.goto(BASE + path)
        ok = r and r.status == 200
        n1 = pg.locator("h1").count()
        t = pg.title(); d = pg.locator('meta[name="description"]').get_attribute("content") or ""
        titles[path], descs[path] = t, d
        good = ok and n1 == 1 and pg.locator("header.sn").count() == 1 and pg.locator("footer").count() == 1 and "QueuedToGo" in t and len(d) > 50
        if h1: good = good and " ".join(pg.inner_text("h1").split()).startswith(h1)
        check(f"{path} loads with one heading, a title, a description, the header and the footer", good, (r and r.status, n1, t, d[:60]))
        check(f"{path} keeps to the screen width", pg.evaluate("document.documentElement.scrollWidth") <= 1440)
        canon = pg.locator('link[rel="canonical"]')
        check(f"{path} has one canonical address, its own", canon.count() == 1 and (urlparse(canon.get_attribute("href") or "").path or "/") == path, canon.count() and canon.get_attribute("href"))
        for a in pg.eval_on_selector_all("a[href]", "as => as.map(a => a.getAttribute('href'))"):
            if a.startswith("/") and not a.startswith("//"): links.add(a.split("#")[0] or "/")
    check("every page has its own title", len(set(titles.values())) == len(titles), titles)
    check("every page has its own description", len(set(descs.values())) == len(descs))

    # Every internal link on those pages resolves (following redirects)
    bad = []
    for href in sorted(links):
        r = pg.request.get(BASE + href, max_redirects=5)
        if r.status >= 400: bad.append((href, r.status))
    check(f"all {len(links)} internal links resolve", not bad, bad)
    check("no Blog link anywhere", not any(h.startswith("/blog") for h in links), [h for h in links if "blog" in h])
    check("Our Story is linked from the site", "/about/story" in links)

    # Unknown slugs and the unpublished story page are 404s
    for path in ["/products/nope", "/solutions/nope"]:
        check(f"{path} is not found", pg.request.get(BASE + path).status == 404)

    # Desktop dropdowns: click, keyboard, Escape, outside click
    pg.goto(BASE + "/")
    btn, panel = pg.locator("#sn-btn-products"), pg.locator("#sn-panel-products")
    check("dropdowns start closed", btn.get_attribute("aria-expanded") == "false" and panel.is_hidden())
    btn.click()
    check("clicking Products opens its menu", btn.get_attribute("aria-expanded") == "true" and panel.is_visible())
    items = [x.strip().split("\n")[0] for x in panel.locator("a.sn-link").all_inner_texts()]
    check("Products lists Live Orders, Event Ticketing and Digital Invitations with descriptions",
          items == ["Live Orders", "Event Ticketing", "Digital Invitations"] and all(len(x.split("\n")) > 1 for x in panel.locator("a.sn-link").all_inner_texts()), items)
    pg.keyboard.press("Escape")
    check("Escape closes it and puts focus back on the button", panel.is_hidden() and pg.evaluate("document.activeElement.id") == "sn-btn-products")
    btn.focus(); pg.keyboard.press("ArrowDown"); pg.wait_for_timeout(150)
    check("ArrowDown opens it and moves into the first item", panel.is_visible() and "Live Orders" in pg.evaluate("document.activeElement.textContent"))
    pg.keyboard.press("ArrowDown")
    pg.wait_for_timeout(100)
    check("ArrowDown moves to the next item", "Event Ticketing" in pg.evaluate("document.activeElement.textContent"))
    pg.mouse.click(1300, 700)
    check("clicking elsewhere closes it", panel.is_hidden())
    pg.locator("#sn-btn-solutions").click()
    sol = [x.strip().split("\n")[0] for x in pg.locator("#sn-panel-solutions a.sn-link").all_inner_texts()]
    check("Solutions lists the six audiences", sol == ["Live Personalization Businesses", "Brand Activation Agencies", "Corporate Event Planners", "Pop-up Vendors", "Wedding Planners", "Event Organizers"], sol)
    pg.locator("#sn-btn-resources").click()
    check("opening another menu closes the first", pg.locator("#sn-panel-solutions").is_hidden() and pg.locator("#sn-panel-resources").is_visible())
    res = [x.strip().split("\n")[0] for x in pg.locator("#sn-panel-resources a.sn-link").all_inner_texts()]
    check("Resources lists Help Center, Getting Started, Tutorials and FAQ", res == ["Help Center", "Getting Started", "Tutorials", "Frequently Asked Questions"], res)
    pg.locator("#sn-panel-resources a.sn-link").first.click(); pg.wait_for_url("**/help")
    check("choosing an item goes there and closes the menu", pg.locator("#sn-panel-resources").is_hidden())
    check("the current section is marked", pg.locator("#sn-btn-resources").get_attribute("aria-current") is not None or pg.locator('.sn [aria-current="page"]').count() >= 1)
    pg.locator("#sn-btn-about").click()
    ab = [x.strip().split("\n")[0] for x in pg.locator("#sn-panel-about a.sn-link").all_inner_texts()]
    check("About lists About, Our Story and Contact", ab == ["About QueuedToGo", "Our Story", "Contact"], ab)
    pg.locator("#sn-btn-about").click()
    pg.locator("#sn-btn-products").hover(); pg.wait_for_timeout(300)
    check("hovering opens a menu with a mouse", pg.locator("#sn-panel-products").is_visible())
    pg.mouse.move(700, 850); pg.wait_for_timeout(400)
    check("... and moving away closes it", pg.locator("#sn-panel-products").is_hidden())

    # Product and solution pages link to real demos and signup
    pg.goto(BASE + "/products/event-ticketing")
    check("a product page's main button goes to sign-up", pg.locator(".pg-hero").get_by_role("link", name="Get Started Free").get_attribute("href") == "/signup")
    check("its demo picture loads", pg.evaluate("[...document.querySelectorAll('.pg-shot img, .pg-frame img')].every(i => i.complete && i.naturalWidth > 0)"))
    pg.goto(BASE + "/solutions/weddings")
    for h in ["Sound familiar?", "The features you'll use most", "An example workflow"]:
        check(f"solution pages have a '{h}' section", pg.get_by_role("heading", name=h).count() == 1)
    bad_tt = []
    for x in ["/", "/demos", "/templates"]:
        pg.goto(BASE + x)
        if "threadtogo" in pg.inner_text("main").lower(): bad_tt.append(x)
    check("ThreadToGo is never shown as a sample brand or form", not bad_tt, bad_tt)

    # Our Story: the founder's words, unchanged, with the two key lines as pull quotes
    pg.goto(BASE + "/about/story")
    body = pg.inner_text("main")
    check("the story opens with its first line under the title", "QueuedToGo was born from a journey that began with a little fear" in pg.inner_text(".pg-hero"))
    check("the story ends with its closing line", "created for those who believe every detail matters." in body)
    check("two lines are set as pull quotes", [q.strip() for q in pg.locator(".pg-quote").all_inner_texts()] == ["When excellence is the standard, no detail is too small.", "Because excellence shouldn’t be a luxury. It should be accessible."])
    pg.goto(BASE + "/about")
    check("the About page links to the story", pg.locator('main a[href="/about/story"]').count() == 1)

    # Pricing: each way to pay is labelled, passes are one-time, and phones show the same prices as desktop
    def prices(page):
        page.goto(BASE + "/pricing")
        return page.evaluate("[...document.querySelectorAll('main .pp-price b, main .hpr-passes li b, main .pr-kinds em')].map(e => e.innerText.trim())")
    pg.goto(BASE + "/pricing")
    kinds = [x.strip() for x in pg.locator(".pr-kinds span").all_inner_texts()]
    check("pricing names the three ways to pay", kinds == ["Monthly subscription", "One-time payment per event", "Booking fee per paid order"], kinds)
    body = pg.inner_text("main")
    check("plans are $29 / $69 / $139 a month and passes $21 / $44 / $99 once", all(x in body for x in ("Ready", "Set", "Go", "$29", "$69", "$139", "Ready Pass", "Set Pass", "Go Pass", "$21", "$44", "$99", "never renews")))
    check("the old pass prices and plan names are gone", not any(x in body for x in ("$59", "$149", "Starter", "Up to 100 guests pass")))
    check("passes are never called monthly", "pass" not in " ".join(t.lower() for t in pg.locator(".pp-plan").all_inner_texts()))
    desk = prices(pg)
    ph2 = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True).new_page()
    check("phones show exactly the same prices as desktop", prices(ph2) == desk and len(desk) >= 7, (desk, prices(ph2)))
    ph2.close()

    # Phone: burger opens a full-height menu with groups and actions
    ph = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True).new_page()
    for path in ["/", "/products/live-orders", "/solutions/pop-up-vendors", "/templates", "/demos", "/pricing", "/faq"]:
        ph.goto(BASE + path)
        check(f"{path} has no sideways scrolling on a phone", ph.evaluate("document.documentElement.scrollWidth") <= 390, ph.evaluate("document.documentElement.scrollWidth"))
    ph.goto(BASE + "/")
    burger, sheet = ph.locator("#sn-burger"), ph.locator("#sn-sheet")
    check("on a phone the bar is a menu button", ph.locator(".sn-bar").is_hidden() and burger.is_visible() and burger.get_attribute("aria-expanded") == "false")
    burger.tap()
    box = sheet.bounding_box()
    check("the menu opens and fills the screen below the bar", sheet.is_visible() and box and box["height"] > 700, box)
    ph.locator("#sn-sheet summary", has_text="Solutions").tap()
    check("groups open to show their links", ph.locator("#sn-sheet").get_by_role("link", name="Wedding Planners").is_visible())
    check("the plain menu links are light on the dark sheet", all(c == "rgb(234, 243, 238)" for c in ph.eval_on_selector_all("#sn-sheet .sn-plain", "as => as.map(a => getComputedStyle(a).color)")))
    check("Log In and Get Started Free are in the menu", sheet.get_by_role("link", name="Log In").is_visible() and sheet.get_by_role("link", name="Get Started Free").is_visible())
    sheet.get_by_role("link", name="Wedding Planners").tap(); ph.wait_for_url("**/solutions/weddings")
    check("following a link closes the menu", sheet.count() == 0 or sheet.is_hidden())

    check("no script errors on any page", not errors, errors[:5])
    b.close()

print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
