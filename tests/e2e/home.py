"""Browser tests for the public homepage and the demo forms (signed out).
  npm run build && npm start      (QTG_DEV_HARNESS isn't needed)
  python3 tests/e2e/home.py
"""
import os, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get("APP_URL", "http://localhost:3000")
SHOTS = os.environ.get("SHOTS", "/tmp/claude-0/app-shots")
os.makedirs(SHOTS, exist_ok=True)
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
    pg.goto(BASE + "/")

    check("page title", pg.title() == "QueuedToGo: order forms and updates for live events", pg.title())
    check("one main heading with the new promise", pg.locator("h1").count() == 1 and pg.inner_text("h1").replace("\n", " ").split() == "Every event. Every order. Every detail. In motion.".split(), pg.inner_text("h1"))
    hero = pg.locator(".hh")
    cta = hero.locator(".hh-cta a")
    check("the hero buttons are Start building and Explore how it works", [t.strip() for t in cta.all_inner_texts()] == ["Start building", "Explore how it works"], cta.all_inner_texts())
    check("Start building goes to sign-up, Explore jumps to how it works", cta.nth(0).get_attribute("href") == "/signup" and cta.nth(1).get_attribute("href") == "#how")
    check("the lede says what it does", pg.inner_text(".hh-lede") == "One powerful platform to create event experiences, manage orders, coordinate production and keep everyone informed.")
    lg = pg.locator(".hn .brand")
    check("the logo arrow comes after the name", lg.locator(".brand-mark").bounding_box()["x"] > lg.locator(".brand-name").bounding_box()["x"])
    desc = pg.locator('meta[name="description"]').get_attribute("content") or ""
    check("search description", "QR-code form" in desc, desc)
    check("share image", (pg.locator('meta[property="og:image"]').get_attribute("content") or "").endswith("/og.png") or pg.locator('meta[property="og:image"]').count() == 1)
    check("the header's Start building goes to sign-up", pg.locator(".hn-act").get_by_role("link", name="Start building").get_attribute("href") == "/signup")
    check("sign in link", pg.get_by_role("link", name="Sign in").first.get_attribute("href") == "/login")
    nav = [t.strip() for t in pg.locator(".hn-nav a").all_inner_texts()]
    check("the navigation has How it works, Features, Solutions and Pricing", nav == ["How it works", "Features", "Solutions", "Pricing"], nav)
    for h in ["#how", "#features", "#solutions", "#pricing"]:
        check(f"the {h} section exists", pg.locator(h).count() == 1)
    check("the navigation stays on screen while scrolling", pg.locator(".hn").evaluate("e => getComputedStyle(e).position") == "sticky")
    # The 3D hero: five objects joined by paths around a core, decorative for screen readers
    ho = pg.locator(".ho")
    check("the 3D scene has a form, an order, the board, an invitation and a text update", all(ho.locator(c).count() == 1 for c in [".ho-form", ".ho-order", ".ho-board", ".ho-invite", ".ho-note"]))
    check("they're joined by glowing paths around the core", ho.locator(".ho-path").count() == 4 and ho.locator(".ho-core").count() == 1)
    check("the scene is hidden from screen readers", ho.get_attribute("aria-hidden") == "true")
    hb, sb = pg.locator(".hh-copy").bounding_box(), ho.bounding_box()
    check("the scene sits beside the headline without covering it", sb["x"] >= hb["x"] + hb["width"] - 40, (hb, sb))
    fb = ho.locator(".ho-form").bounding_box()
    check("the scene stays inside its own column", fb["x"] >= sb["x"] - 60, (fb, sb))
    pg.mouse.move(1200, 300); pg.wait_for_timeout(500)
    check("the scene tilts toward the pointer", float(ho.evaluate("e => getComputedStyle(e).getPropertyValue('--px')") or 0) > 0.1)
    # Sections in order
    order = pg.evaluate("[...document.querySelectorAll('main > section')].map(s => s.className.split(' ')[0])")
    check("sections follow the story", order == ["hh", "hv", "hs", "hf", "hb6", "hp", "he", "hg", "hpay", "hu", "hpr", "hq", "hz"], order)
    check("the value statement makes no invented claims", not any(c.isdigit() for c in pg.inner_text(".hv")), pg.inner_text(".hv"))
    check("how it works has three illustrated stages", pg.locator(".hs-step").count() == 3 and [h.strip() for h in pg.locator(".hs-step h3").all_inner_texts()] == ["Create your experience", "Manage everything", "Keep everyone connected"])
    check("the feature showcase has seven different tiles", pg.locator(".bento .bt").count() == 7 and len(set(pg.evaluate("[...document.querySelectorAll('.bento .bt')].map(e => e.className)"))) == 7)
    check("six use cases", [h.strip() for h in pg.locator(".hu-card h3").all_inner_texts()] == ["Live embroidery", "Event planners", "Pop-up vendors", "Creative brands", "Ticketed events", "Weddings and private events"])
    check("final call to action", pg.inner_text("#hm-end") == "Your next event deserves a better way to work." and pg.get_by_role("link", name="Start building with QueuedToGo").get_attribute("href") == "/signup")
    foot = [h.strip() for h in pg.locator("footer h3").all_inner_texts()]
    check("the footer has product, solutions, pricing, support and legal", foot == ["Product", "Solutions", "Pricing", "Support", "Legal"], foot)
    # Screenshots and images
    pg.evaluate("window.scrollTo(0, document.body.scrollHeight)"); pg.wait_for_timeout(300)
    for y in range(0, pg.evaluate("document.body.scrollHeight"), 700):
        pg.evaluate(f"window.scrollTo(0, {y})"); pg.wait_for_timeout(60)
    pg.wait_for_timeout(800)
    imgs = pg.locator("main img")
    broken = pg.evaluate("[...document.querySelectorAll('main img')].filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src)")
    check("all pictures load", imgs.count() >= 4 and not broken, (imgs.count(), broken))
    check("every picture has a description", all(len(imgs.nth(i).get_attribute("alt") or "") > 10 for i in range(imgs.count())))
    check("sections fade in as they're reached", pg.locator(".rv.in").count() >= 10)
    # Pricing
    prices = pg.locator(".pp-price b").all_inner_texts()
    check("three paid plans and no Free plan", prices == ["$29", "$69", "$139"], prices)
    pg.get_by_role("radio", name="Yearly").click(); pg.wait_for_timeout(200)
    yp = pg.locator(".pp-price b").all_inner_texts()
    check("the yearly switch shows the real yearly prices", yp == ["$290", "$690", "$1,390"] and "a year" in pg.locator(".pp-price").first.inner_text(), yp)
    check("... and says what that is a month", "$24.17 a month" in pg.locator(".pp-alt").first.inner_text())
    pg.get_by_role("radio", name="Monthly").click()
    check("no free trial or Free plan offered anywhere on the page", not any(x in pg.inner_text("#pricing").lower() for x in ["free trial", "free plan", "14-day"]))
    check("plan buttons say Choose and go to sign-up", pg.get_by_role("link", name="Choose Pro").get_attribute("href") == "/signup")
    passes = pg.inner_text(".hpr-passes")
    check("event pass prices and texts", all(x in passes for x in ("$59", "$99", "$149", "300 texts", "900 texts", "2,000 texts")), passes)
    check("passes work for any kind of form", "orders, tickets or RSVPs" in passes)
    check("the pricing intro says building is free", "Build and test your forms for free" in pg.inner_text("#pricing"))
    first = pg.locator(".hq details").first
    first.locator("summary").click()
    check("questions open", first.get_attribute("open") is not None)
    check("contact and legal links in the footer", pg.locator('footer a[href="/terms"]').count() == 1 and pg.locator('footer a[href="/privacy"]').count() == 1 and pg.locator('footer a[href="/terms-of-service"]').count() == 1 and pg.locator('footer a[href^="mailto:"]').count() == 1)
    pg.goto(BASE + "/"); pg.keyboard.press("Tab")
    check("skip link comes first", pg.evaluate("document.activeElement.textContent") == "Skip to content")
    rmc = b.new_context(viewport={"width": 1366, "height": 860}, reduced_motion="reduce"); rm = rmc.new_page(); rm.goto(BASE + "/"); rm.wait_for_timeout(600)
    check("with reduced motion nothing moves and everything is visible", rm.locator(".ho-pulse").first.is_hidden() and rm.locator(".rv").first.evaluate("e => getComputedStyle(e).opacity") == "1" and rm.locator(".ho-scene").evaluate("e => getComputedStyle(e).animationName") == "none")
    rmc.close()
    ph = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True).new_page()
    ph.goto(BASE + "/"); ph.wait_for_timeout(800)
    check("no sideways scrolling on a phone", ph.evaluate("document.documentElement.scrollWidth") <= 390, ph.evaluate("document.documentElement.scrollWidth"))
    check("on a phone the menu folds into a button", not ph.locator(".hn-nav").is_visible() and ph.locator(".hn-menu summary").is_visible())
    ph.locator(".hn-menu summary").click()
    check("... which opens every link and Start building", ph.locator(".hn-sheet").get_by_role("link", name="Pricing").is_visible() and ph.locator(".hn-sheet").get_by_role("link", name="Start building").is_visible())
    ph.locator(".hn-menu summary").click()
    hb2, sb2 = ph.locator(".hh .hh-cta").bounding_box(), ph.locator(".ho").bounding_box()
    check("on a phone the 3D scene comes after the headline and buttons", sb2["y"] >= hb2["y"] + hb2["height"] - 10, (hb2, sb2))
    ph.screenshot(path=f"{SHOTS}/home-phone.png", full_page=True)


    # One working sample form per template, shown live in phone frames
    check("sample forms heading", pg.inner_text("#hm-ex") == "Design it like it’s yours. Because it is.".replace("’", "'") or "yours" in pg.inner_text("#hm-ex"))
    frames = pg.locator(".hm-device iframe")
    check("one sample form for each of the 10 templates", frames.count() == 10, frames.count())
    srcs = [frames.nth(i).get_attribute("src") for i in range(frames.count())]
    check("each frame shows a different template", len(set(srcs)) == 10 and all(x.startswith("/demo/template/") for x in srcs), srcs)
    kinds = pg.locator(".hm-ex-item figcaption small").all_inner_texts()
    check("orders, tickets and RSVPs are all represented", {"Take orders", "Sell tickets", "Collect RSVPs"} <= set(kinds), kinds)
    frames.first.scroll_into_view_if_needed()
    f1 = pg.frame_locator(".hm-device iframe").first
    check("the first sample loads inside its frame", len(f1.locator(".qf-title").inner_text(timeout=10000)) > 0)
    check("no demo strip inside the frame", f1.locator(".demo-bar").count() == 0)
    check("frames have titles for screen readers", all("working demo" in (frames.nth(i).get_attribute("title") or "") for i in range(10)))
    rowl = pg.locator(".hm-ex-row")
    x0 = rowl.evaluate("e => e.scrollLeft")
    pg.click("button[aria-label='Next sample form']"); pg.wait_for_timeout(900)
    x1 = rowl.evaluate("e => e.scrollLeft")
    check("the Next arrow scrolls to more samples", x1 > x0, (x0, x1))
    pg.click("button[aria-label='Previous sample form']"); pg.wait_for_timeout(900)
    check("the Previous arrow scrolls back", rowl.evaluate("e => e.scrollLeft") < x1)
    rowl.evaluate("e => e.scrollLeft = e.scrollWidth"); pg.wait_for_timeout(1000)
    fl = pg.frame_locator(".hm-device iframe").last
    check("the last sample loads when scrolled to", len(fl.locator(".qf-title").first.inner_text(timeout=15000)) > 0)
    hdr = pg.request.get(BASE + "/demo?frame=1").headers
    # The page policy goes out enforced or report-only (CSP_ENFORCE); X-Frame-Options blocks framing either way.
    csp = hdr.get("content-security-policy", "") or hdr.get("content-security-policy-report-only", "")
    check("demo pages may be framed by this site only", hdr.get("x-frame-options") == "SAMEORIGIN" and "frame-ancestors 'self'" in csp and "frame-ancestors 'none'" not in csp, csp)
    hdr = pg.request.get(BASE + "/login").headers
    check("every other page refuses to be framed", hdr.get("x-frame-options") == "DENY" and "frame-ancestors 'none'" in (hdr.get("content-security-policy", "") or hdr.get("content-security-policy-report-only", "")), hdr)
    pol = hdr.get("content-security-policy", "") + " " + hdr.get("content-security-policy-report-only", "")
    check("pages carry a script policy with a per-request nonce", "'nonce-" in pol and "object-src 'none'" in pol, pol[:200])
    hdr = pg.request.get(BASE + "/demonstration-not-a-demo").headers
    check("only the demo paths are framable", hdr.get("x-frame-options") == "DENY", hdr)

    # How it works: summary, three experiences as tabs, and what's included
    pg.goto(BASE + "/")
    how = pg.locator(".hf-more")
    check("How it works opens with a summary of the whole platform", all(x in how.locator(".hw-sum").inner_text() for x in ["order form", "ticketed event", "digital invitation", "text updates"]))
    tabs = how.get_by_role("tab")
    check("three experiences, as tabs", tabs.all_inner_texts() == ["Live event forms", "Ticketed events", "Digital invitations"], tabs.all_inner_texts())
    check("the first is shown first, with three steps", tabs.nth(0).get_attribute("aria-selected") == "true" and how.locator(".hw-panel:not([hidden]) .hm-steps li").count() == 3 and "Build your order form" in how.locator(".hw-panel:not([hidden])").inner_text())
    tabs.nth(1).click()
    check("choosing Ticketed events shows its steps", "Set up your tickets" in how.locator(".hw-panel:not([hidden])").inner_text() and tabs.nth(1).get_attribute("aria-selected") == "true" and how.locator(".hw-panel:not([hidden])").count() == 1)
    tabs.nth(1).focus(); pg.keyboard.press("ArrowRight")
    check("arrow keys move between tabs", tabs.nth(2).get_attribute("aria-selected") == "true" and "Design your invitation" in how.locator(".hw-panel:not([hidden])").inner_text() and pg.evaluate("() => document.activeElement.id") == "hw-tab-invites")
    pg.keyboard.press("Home")
    check("Home goes back to the first", tabs.nth(0).get_attribute("aria-selected") == "true")
    check("every step's text is in the page for search engines, even on hidden tabs", how.locator(".hw-panel .hm-steps li").count() == 9)
    inc = how.locator(".hw-inc-list li b").all_inner_texts()
    check("what every experience includes is listed", len(inc) == 5 and "Event-day tools" in inc, inc)

    # Payments and tickets
    pg.goto(BASE + "/")
    check("the menu links to pricing", pg.locator('.hn-nav a[href="#pricing"]').count() == 1)
    tix = pg.locator("#tickets")
    check("a section explains getting paid and selling tickets", tix.get_by_role("heading", name="Get paid your way").count() == 1 and "Stripe or Square" in tix.inner_text())
    check("it states the booking fee range", "0.5% to 3%" in tix.inner_text(), tix.inner_text()[-200:])
    check("the FAQ answers whether you can sell tickets", pg.get_by_text("Can I sell tickets to a paid event?").count() == 1)


    # Legal pages: Terms of Service with the clauses that matter, linked from the footer and the sitemap
    pg.goto(BASE + "/terms-of-service")
    tos = pg.locator("article").inner_text()
    check("Terms of Service page states auto-renewal, cancellation, arbitration and the class waiver",
          all(x in tos for x in ["renew automatically", "cancel online at any time", "binding individual arbitration", "No class actions", "Opting out", "Limitation of liability", "Copyright complaints"]), tos[:200])
    check("Terms of Service names the operator and governing law", "ThreadToGo LLC" in tos and "laws of the State of Maryland" in tos)
    pg.goto(BASE + "/privacy")
    pv = pg.locator("article").inner_text()
    check("privacy policy lists every provider that handles personal data", all(x in pv for x in ["Stripe", "Square", "Twilio", "Supabase", "Vercel", "Google", "Cloudflare"]), pv[:200])
    check("privacy policy covers cookies, children and state privacy rights", all(x in pv for x in ["Cookies", "Children", "Appeal", "do not sell"]), pv[:200])
    pg.goto(BASE + "/")

    # Search engines: robots.txt, sitemap, structured data, and private pages kept out of results
    import json as _json, re as _re
    txt = pg.request.get(BASE + "/robots.txt").text()
    check("robots.txt allows the site, blocks API routes and points to the sitemap", "Allow: /" in txt and "Disallow: /api/" in txt and "Sitemap: " in txt and "Disallow: /\n" not in txt, txt)
    sm = pg.request.get(BASE + "/sitemap.xml").text()
    check("sitemap lists the public pages and no private ones", all(f"/{p}</loc>" in sm for p in ["", "signup", "privacy", "terms", "terms-of-service"]) and "/w/" not in sm and "/demo" not in sm, sm[:300])
    home = pg.request.get(BASE + "/").text()
    m = _re.search(r'<script type="application/ld\+json"[^>]*>(.*?)</script>', home, _re.S)
    types = [g["@type"] for g in _json.loads(m.group(1))["@graph"]] if m else []
    check("homepage has Organization, WebSite, SoftwareApplication and FAQPage data", types == ["Organization", "WebSite", "SoftwareApplication", "FAQPage"], types)
    check("homepage has a canonical link and a description", 'rel="canonical"' in home and 'name="description"' in home)
    check("homepage is indexable", "noindex" not in home and not pg.request.get(BASE + "/").headers.get("x-robots-tag"))
    for path in ["/w/anything", "/f/a/b", "/t/x", "/r/x", "/pay/x", "/onboarding", "/forgot-password", "/demo"]:
        check(f"{path} is kept out of search results", pg.request.get(BASE + path, max_redirects=0).headers.get("x-robots-tag") == "noindex")

    # Demo order forms: work like real ones, save nothing
    posts = []
    pg.on("request", lambda r: posts.append(r.url) if r.method == "POST" else None)
    pg.goto(BASE + "/demo")
    check("demo says nothing is saved", "nothing you type is saved or sent" in pg.inner_text(".demo-bar"))
    check("the demo is the real Style and Sip form", pg.inner_text(".qf-title") == "Style and Sip")
    pg.get_by_role("button", name="Submit").click()
    check("demo checks answers like a real form", pg.locator(".qf-ferr:not(:empty)").count() >= 1)
    pg.get_by_label("Your name").fill("Lena Ortiz"); pg.get_by_label("Mobile number").fill("(555) 123-4567"); pg.get_by_label("Email").fill("lena@example.com")
    pg.get_by_role("button", name="Submit").click()
    pg.wait_for_selector(".qf-done")
    card = pg.inner_text(".qf-card")
    check("demo shows the real thank-you screen", "QTG-1042" in card and "Tote bag" in card, card)
    check("demo sends nothing to the server", not posts, posts)
    pg.locator(".qf-done a.lk").click()
    pg.wait_for_url("**/demo/track")
    check("demo tracking page", "In production" in pg.inner_text("main") and "QTG-1042" in pg.inner_text("h1") and "threadtogo" in pg.inner_text("main").lower())

    pg.goto(BASE + "/demo/embroidery")
    pg.get_by_label("Your Name").fill("Ada Byron"); pg.get_by_label("Mobile Number").fill("(555) 987-6543"); pg.get_by_label("Email").fill("ada@example.com")
    pg.get_by_label("Personalization").fill("ADA")
    pg.locator(".qf-opt", has_text="BLUE").click(); pg.locator(".qf-opt", has_text="VARSITY").click(); pg.locator(".qf-opt", has_text="GOLD").click()
    pg.get_by_role("button", name="SUBMIT").click()
    pg.wait_for_selector(".qf-done")
    check("the live-embroidery demo takes an order", "QTG-1042" in pg.inner_text(".qf-card"))
    check("the live-embroidery demo sends nothing to the server", not posts, posts)

    # Demo invitation
    pg.goto(BASE + "/demo/invitation")
    pg.get_by_role("button", name="Tap the seal to open").click()
    pg.get_by_role("button", name="Accept your invitation").click(timeout=8000)
    pg.get_by_label("Your name").fill("Ava Stone"); pg.get_by_label("Email").fill("ava@example.com")
    pg.locator('.qf-opt[data-rsvp="yes"]').click()
    pg.get_by_role("button", name="Send my RSVP").click()
    pg.wait_for_selector(".qf-done")
    check("demo invitation takes an RSVP", "Ava" in pg.inner_text(".qf-card"))
    check("demo invitation sends nothing to the server", not posts, posts)
    check("demo pages aren't indexed", "noindex" in (pg.locator('meta[name="robots"]').get_attribute("content") or ""))

    # Every template's sample form works full screen
    keys = ["market-stall","live-personalisation","food-truck","merch-table","concert-night","workshop","wedding","birthday","baby-shower","community"]
    ok = []
    for k in keys:
        r = pg.request.get(BASE + f"/demo/template/{k}")
        ok.append(r.status == 200 and "noindex" in r.text())
    check("all 10 template demo pages load and are not indexed", all(ok), ok)
    check("an unknown template is a 404", pg.request.get(BASE + "/demo/template/nope").status == 404)
    pg.goto(BASE + "/demo/template/live-personalisation")
    tg = pg.get_by_role("radiogroup", name="Thread colour")
    check("Live personalisation asks thread colour as a colour question", tg.count() == 1 and tg.get_by_role("radio").count() == 4)
    pg.goto(BASE + "/demo/template/merch-table")
    check("Merch table has a colour question", pg.get_by_role("radiogroup", name="Colour").count() == 1)
    pg.goto(BASE + "/demo/template/food-truck")
    check("template demo says it's a sample and nothing is saved", "Food truck template" in pg.inner_text(".demo-bar") and "nothing you type is saved" in pg.inner_text(".demo-bar"))
    check("template demo links back to more samples", pg.locator(".demo-bar a[href='/#examples']").count() == 1)
    posts2 = []
    pg.on("request", lambda r: posts2.append(r.url) if r.method == "POST" else None)
    pg.locator(".qf-card button[type=submit]").last.click()
    pg.wait_for_timeout(800)
    check("template demo checks answers like a real form", pg.locator(".qf-ferr:not(:empty)").count() >= 1)
    check("template demo sends nothing to the server", not posts2, posts2)

    check("no page errors", not errors, errors)
    b.close()

print(f"\n{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
