"""Browser tests for styling question help text: click it in the preview to style that question's help
text, or use Design → Typography → All help text.

  QTG_DEV_HARNESS=1 npm run build && QTG_DEV_HARNESS=1 npm start
  python3 tests/e2e/helptext.py
"""
import os, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get("APP_URL", "http://localhost:3000")
results = []

def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  -> {detail}"), flush=True)

def st(pg, sel, prop):
    return pg.eval_on_selector(sel, f"e => getComputedStyle(e).{prop}")

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1440, "height": 950})
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(BASE + "/dev/builder")
    helps = pg.locator(".b-frame .qf-help[data-kind=help]")
    check("question help text is a styleable element in the preview", helps.count() >= 1)
    h1 = ".b-frame .qf-help[data-kind=help] >> nth=0"
    check("defaults keep the original size and spacing", st(pg, h1, "fontSize") == "13px" and st(pg, h1, "marginTop") == "-4px" and st(pg, h1, "opacity") == "1")
    first_sid = helps.first.get_attribute("data-sid")

    pg.get_by_role("tab", name="Design").click()
    helps.first.click(); pg.wait_for_timeout(400)
    part = pg.get_by_role("group", name="Part to style")
    check("clicking help text selects it for styling", part.get_by_role("button", name="Help text").get_attribute("aria-pressed") == "true")
    el = pg.locator(".dsec", has_text="Element ID")
    check("the panel names it", "help text" in el.inner_text().lower())
    el.get_by_role("spinbutton", name="Font size", exact=True).fill("16"); pg.wait_for_timeout(400)
    check("its size can be changed", st(pg, f'.b-frame [data-sid="{first_sid}"]', "fontSize") == "16px", st(pg, f'.b-frame [data-sid="{first_sid}"]', "fontSize"))
    el.locator("select[aria-label=Font]").first.select_option(label="Graduate (college block)"); pg.wait_for_timeout(400)
    check("its font can be changed", "Graduate" in st(pg, f'.b-frame [data-sid="{first_sid}"]', "fontFamily"))
    check("... without touching the label", "Graduate" not in st(pg, f'.b-frame [data-sid="{first_sid.replace("__help", "__label")}"]', "fontFamily"))

    # All help text, from Typography
    pg.keyboard.press("Escape")
    allh = pg.locator("details.sub", has=pg.locator("summary", has_text="All help text"))
    if allh.count() == 0:
        pg.locator(".dsec > summary", has_text="Typography").click(); pg.wait_for_timeout(300)
    check("Typography has All help text", allh.count() == 1)
    if allh.get_attribute("open") is None: allh.locator("summary").click(); pg.wait_for_timeout(200)
    allh.get_by_role("textbox", name="Text colour colour code").fill("#C62828"); pg.wait_for_timeout(400)
    cols = pg.eval_on_selector_all(".b-frame .qf-help[data-kind=help]", "els => els.map(e => getComputedStyle(e).color)")
    check("All help text changes every question's help text", cols and all(c == "rgb(198, 40, 40)" for c in cols), cols)
    check("the per-question size change is kept", st(pg, f'.b-frame [data-sid="{first_sid}"]', "fontSize") == "16px")
    pg.get_by_role("button", name="Undo", exact=True).click(); pg.wait_for_timeout(400)
    check("Undo works", st(pg, h1, "color") != "rgb(198, 40, 40)")
    check("no page errors", not errors, errors[:3])
    b.close()

print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
