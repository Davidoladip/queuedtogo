"""Browser tests for holiday themes and animated backgrounds on the public form.

  QTG_DEV_HARNESS=1 npm run build && QTG_DEV_HARNESS=1 npm start
  python3 tests/e2e/fx.py
"""
import os, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get("APP_URL", "http://localhost:3000")
results = []

def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  -> {detail}"), flush=True)

HOLIDAYS = ["christmas", "winter", "hanukkah", "kwanzaa", "new-year", "lunar-new-year", "valentines", "st-patricks", "eid", "easter", "july-4", "halloween", "thanksgiving", "diwali", "birthday"]

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1280, "height": 900})
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and "ERR_TUNNEL_CONNECTION_FAILED" not in m.text and errors.append(m.text))

    pg.goto(BASE + "/dev/form?holiday=christmas")
    fx = pg.locator(".qf-fx")
    check("the public form shows the animated background", fx.count() == 1 and pg.locator(".qf-fx > i").count() == 3)
    check("the animation is hidden from screen readers", fx.get_attribute("aria-hidden") == "true")
    check("it never catches clicks", fx.evaluate("e => getComputedStyle(e).pointerEvents") == "none")
    # The form card is above the particles: the element at the card's centre belongs to the card.
    box = pg.locator(".qf-card").bounding_box()
    top = pg.evaluate(f"document.elementFromPoint({box['x'] + box['width'] / 2}, {box['y'] + 60}).closest('.qf-card') !== null")
    check("the form sits above the animation", top)
    first = pg.locator(".qf-fx > i").first
    t0 = first.evaluate("e => getComputedStyle(e).transform")
    pg.wait_for_timeout(700)
    t1 = first.evaluate("e => getComputedStyle(e).transform")
    check("the particles move", t0 != t1, (t0, t1))
    tog = pg.get_by_role("button", name="Pause background animation")
    check("there's a pause button", tog.count() == 1 and tog.get_attribute("aria-pressed") == "false")
    tog.click()
    check("pausing stops the animation", first.evaluate("e => getComputedStyle(e).animationPlayState").startswith("paused"))
    play = pg.get_by_role("button", name="Play background animation")
    check("... and the button offers Play", play.count() == 1 and play.get_attribute("aria-pressed") == "true")
    play.click()
    check("playing starts it again", first.evaluate("e => getComputedStyle(e).animationPlayState").startswith("running"))
    check("no sideways scrolling from the oversized layers", pg.evaluate("document.documentElement.scrollWidth") <= 1280)

    # Reduced motion: particles stay as decoration but don't move.
    rm = b.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce", is_mobile=True)
    rp = rm.new_page()
    rp.goto(BASE + "/dev/form?holiday=valentines")
    check("with reduced motion the hearts are still shown", rp.locator(".qf-fx > i").count() == 3)
    check("... but don't move", rp.locator(".qf-fx > i").first.evaluate("e => getComputedStyle(e).animationName") == "none")
    check("no sideways scrolling on a phone", rp.evaluate("document.documentElement.scrollWidth") <= 390)
    rm.close()

    # Every holiday theme renders.
    bad = []
    for h in HOLIDAYS:
        pg.goto(BASE + f"/dev/form?holiday={h}")
        if pg.locator(".qf-fx > i").count() != 3 or "data:image/svg+xml" not in pg.locator(".qf-fx > i").nth(1).evaluate("e => getComputedStyle(e).backgroundImage"):
            bad.append(h)
    check("all 15 holiday themes draw their animation", not bad, bad)

    pg.goto(BASE + "/dev/form")
    check("forms without an animation have no layer or pause button", pg.locator(".qf-fx").count() == 0 and pg.locator(".qf-fx-toggle").count() == 0)

    check("no browser errors", not errors, errors[:5])
    b.close()

passed = sum(results)
print(f"\n{passed}/{len(results)} passed")
sys.exit(0 if passed == len(results) else 1)
