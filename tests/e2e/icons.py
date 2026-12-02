"""Browser tests for the Icon choice question on the public form.

  QTG_DEV_HARNESS=1 npm run build && QTG_DEV_HARNESS=1 npm start
  python3 tests/e2e/icons.py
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
    pg = b.new_page(viewport={"width": 1100, "height": 900})
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and "ERR_TUNNEL_CONNECTION_FAILED" not in m.text and errors.append(m.text))

    pg.goto(BASE + "/dev/form?icons=1")
    grp = pg.get_by_role("radiogroup", name="How are you feeling?")
    check("the icon question is a labelled group of choices", grp.count() == 1)
    radios = grp.get_by_role("radio")
    check("each icon is a choice named by its label", radios.count() == 4 and grp.get_by_role("radio", name="Kiss").count() == 1)
    check("the group says it's required", grp.get_attribute("aria-required") == "true")
    pg.locator(".qf-ic", has_text="Kiss").click()
    check("tapping an icon picks it", grp.get_by_role("radio", name="Kiss").is_checked())
    pg.wait_for_timeout(400)
    check("icons are 3D embroidery by default", pg.locator(".qf-icons.st-puff").count() == 1)
    lifted = pg.locator(".qf-ic", has_text="Kiss").locator("svg").evaluate("e => getComputedStyle(e).transform")
    flat = pg.locator(".qf-ic", has_text="Love").locator("svg").evaluate("e => getComputedStyle(e).transform")
    check("3D: the chosen icon lifts off the fabric", lifted != flat and lifted != "none", (lifted, flat))
    shadow = pg.locator(".qf-ic", has_text="Kiss").locator("svg").evaluate("e => getComputedStyle(e).filter")
    check("3D: icons cast a shadow", "drop-shadow" in shadow, shadow)
    check("3D: raised satin stitching with light and shade", pg.locator(".qf-ic", has_text="Love").locator(".qf-st-light").evaluate("e => getComputedStyle(e).opacity") != "0"
          and pg.locator(".qf-ic", has_text="Love").locator(".qf-st-fill").evaluate("e => getComputedStyle(e).opacity") == "1")
    pg.goto(BASE + "/dev/form?icons=1&iconstyle=embroidered")
    grp = pg.get_by_role("radiogroup", name="How are you feeling?")
    pg.locator(".qf-ic", has_text="Kiss").click(); pg.wait_for_timeout(400)
    sat = pg.locator(".qf-ic", has_text="Kiss").locator(".qf-st-fill").evaluate("e => getComputedStyle(e).opacity")
    other = pg.locator(".qf-ic", has_text="Love").locator(".qf-st-fill").evaluate("e => getComputedStyle(e).opacity")
    check("the chosen icon fills with satin stitching; others stay outlined", sat == "1" and other == "0", (sat, other))
    dash = pg.locator(".qf-ic", has_text="Love").locator(".qf-st-line").evaluate("e => getComputedStyle(e).strokeDasharray")
    check("icons are drawn as a stitched outline", dash not in ("none", ""), dash)
    ids = pg.evaluate("[...document.querySelectorAll('.qf-stitch pattern')].map(p => p.id)")
    check("each icon's stitch pattern has its own id", len(ids) == len(set(ids)) == 4, ids)
    pg.goto(BASE + "/dev/form?icons=1&iconstyle=glossy")
    check("glossy 3D: smooth shaded icons without stitches", pg.locator(".qf-icons.st-glossy").count() == 1
          and pg.locator(".qf-st-line").first.evaluate("e => getComputedStyle(e).display") == "none"
          and pg.locator(".qf-st-solid").first.evaluate("e => getComputedStyle(e).opacity") == "1")
    pg.goto(BASE + "/dev/form?icons=1")
    grp = pg.get_by_role("radiogroup", name="How are you feeling?")
    pg.locator(".qf-ic", has_text="Star").click()
    pg.locator(".qf-ic", has_text="Star").click()
    check("picking another replaces it (one choice)", grp.get_by_role("radio", name="Star").is_checked() and not grp.get_by_role("radio", name="Kiss").is_checked())
    # keyboard
    grp.get_by_role("radio", name="Star").focus()
    pg.keyboard.press("ArrowRight")
    check("arrow keys move between icons", grp.get_by_role("radio", name="Kiss").is_checked())
    ring = pg.locator(".qf-ic", has_text="Kiss").locator("span").first.evaluate("e => { const s = getComputedStyle(e); return [s.outlineStyle, s.boxShadow]; }")
    check("the focused icon shows a focus ring", ring[0] != "none" or ring[1] != "none", ring)

    pg.goto(BASE + "/dev/form?icons=many")
    grp = pg.get_by_role("group", name="How are you feeling?")
    check("when several are allowed, they're checkboxes", grp.get_by_role("checkbox").count() == 4)
    pg.locator(".qf-ic", has_text="Love").click(); pg.locator(".qf-ic", has_text="Party").click()
    check("guests can pick several", grp.get_by_role("checkbox", name="Love").is_checked() and grp.get_by_role("checkbox", name="Party").is_checked())

    # each icon's own colour
    pg.goto(BASE + "/dev/form?icons=1&iconcolors=1")
    col = lambda t: pg.locator(".qf-ic", has_text=t).locator("svg").evaluate("e => getComputedStyle(e).color")
    accent = pg.locator(".qf-ic", has_text="Star").locator("svg").evaluate("e => getComputedStyle(e).color")
    check("an icon can have its own colour", col("Love") == "rgb(224, 36, 79)" and col("Kiss") == "rgb(201, 162, 39)", (col("Love"), col("Kiss")))
    check("icons without one use the form's colour", accent not in ("rgb(224, 36, 79)", "rgb(201, 162, 39)"), accent)
    pg.locator(".qf-ic", has_text="Love").click(); pg.wait_for_timeout(300)
    check("the icon keeps its colour when chosen", col("Love") == "rgb(224, 36, 79)", col("Love"))
    pg.locator(".qf-icons").screenshot(path="/tmp/icons-colours.png")

    m = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True); mp = m.new_page()
    mp.goto(BASE + "/dev/form?icons=1")
    check("icons fit on a phone", mp.evaluate("document.documentElement.scrollWidth") <= 390)
    mp.locator(".qf-icons").screenshot(path="/tmp/icons-phone.png")
    m.close()
    pg.goto(BASE + "/dev/form?icons=1"); pg.locator(".qf-ic", has_text="Love").click()
    pg.locator(".qf-icons").screenshot(path="/tmp/icons-desktop.png")

    check("no browser errors", not errors, errors[:5])
    b.close()

passed = sum(results)
print(f"\n{passed}/{len(results)} passed")
sys.exit(0 if passed == len(results) else 1)
