"""Browser tests for varsity fonts in the form builder: the Varsity and Jersey font styles, the
"Varsity and athletic" group in every font menu, and the fonts loading on the form.

  QTG_DEV_HARNESS=1 npm run build && QTG_DEV_HARNESS=1 npm start
  python3 tests/e2e/varsity.py
"""
import os, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get("APP_URL", "http://localhost:3000")
results = []
VARSITY = ["Graduate (college block)", "Alfa Slab One (heavy varsity)", "Holtwood One SC (letterman)", "Rye (vintage collegiate)",
           "Squada One (jersey block)", "Anton (team name)", "Black Ops One (stencil)", "Yellowtail (team script)"]

def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  -> {detail}"), flush=True)

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1440, "height": 950})
    errors, fonts = [], []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("request", lambda r: fonts.append(r.url) if "fonts.googleapis.com" in r.url else None)
    pg.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(status=200, content_type="text/css", body=""))
    pg.goto(BASE + "/dev/builder")
    pg.get_by_role("tab", name="Design").click()
    sec = pg.locator(".dsec", has_text="Typography").first
    if not sec.locator(".fontpick").is_visible(): sec.locator("summary, button").first.click(); pg.wait_for_timeout(300)
    styles = [t.strip() for t in sec.locator(".fontpick button span").all_inner_texts()]
    check("Varsity and Jersey are one-click font styles", "Varsity" in styles and "Jersey" in styles, styles)
    sec.locator(".fontpick button", has_text="Varsity").click(); pg.wait_for_timeout(400)
    title = pg.locator(".b-frame .qf-title")
    check("Varsity sets the heading in Graduate, in capitals", "Graduate" in title.evaluate("e => getComputedStyle(e).fontFamily") and title.evaluate("e => getComputedStyle(e).textTransform") == "uppercase")
    check("the form loads Graduate from Google Fonts", any("family=Graduate" in u for u in fonts), [u for u in fonts if "Graduate" in u][:1])
    sec.locator(".fontpick button", has_text="Jersey").click(); pg.wait_for_timeout(400)
    check("Jersey sets the heading in Alfa Slab One", "Alfa Slab One" in title.evaluate("e => getComputedStyle(e).fontFamily"))

    # Every font menu has the varsity group: style one choice button in Yellowtail
    pg.locator(".b-frame .qf-opt", has_text="Hoodie").first.click(); pg.wait_for_timeout(400)
    sel = pg.locator(".dsec select[aria-label=Font]").first
    group = sel.locator("optgroup[label='Varsity and athletic'] option").all_inner_texts()
    check("font menus list the eight varsity fonts in their own group", group == VARSITY, group)
    sel.select_option(label="Yellowtail (team script)"); pg.wait_for_timeout(400)
    fam = pg.evaluate("() => { const o=[...document.querySelectorAll('.b-frame .qf-opt')].find(e=>e.innerText.trim().startsWith('Hoodie')); return getComputedStyle(o.querySelector('span')).fontFamily; }")
    check("a choice button can use a varsity font", "Yellowtail" in fam, fam)
    check("... and it loads", any("family=Yellowtail" in u for u in fonts))
    check("no page errors", not errors, errors[:3])
    b.close()

print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
