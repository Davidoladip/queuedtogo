"""Browser tests for character limits on short and long answers.

  QTG_DEV_HARNESS=1 npm run build && QTG_DEV_HARNESS=1 npm start
  python3 tests/e2e/chars.py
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

    pg.goto(BASE + "/dev/form?chars=1")
    box = pg.get_by_label("Name tag text")
    field = pg.locator(".qf-field", has=box)
    check("the box has the limit", box.get_attribute("maxlength") == "12")
    check("guests are told the limit", field.locator(".qf-count-rule").inner_text() == "Up to 12 characters.")
    check("... and screen readers hear it with the box", "Up to 12 characters." in box.evaluate("e => e.getAttribute('aria-describedby').split(' ').map(i => document.getElementById(i)?.textContent || '').join(' ')"))
    n = field.locator(".qf-count-n")
    check("the counter starts at 0/12", n.inner_text() == "0/12", n.inner_text())
    box.press_sequentially("Happy")
    check("the counter follows typing", n.inner_text() == "5/12", n.inner_text())
    box.press_sequentially(" Birthday!!")
    check("typing stops at the limit", box.input_value() == "Happy Birthd" and n.inner_text() == "12/12", (box.input_value(), n.inner_text()))
    check("the counter stands out near the limit", "near" in (n.get_attribute("class") or ""))
    field.screenshot(path="/tmp/chars-max.png")

    pg.goto(BASE + "/dev/form?chars=min")
    field = pg.locator(".qf-field", has=pg.get_by_label("Name tag text"))
    check("a fewest-and-most limit says both", field.locator(".qf-count-rule").inner_text() == "Between 3 and 12 characters.")
    check("the box knows the fewest", pg.get_by_label("Name tag text").get_attribute("minlength") == "3")

    pg.goto(BASE + "/dev/form?chars=1&count=off")
    field = pg.locator(".qf-field", has=pg.get_by_label("Name tag text"))
    check("with the counter off nothing shows ...", field.locator(".qf-count-n").count() == 0 and field.locator("#qc-nick").get_attribute("class") == "sr-only")
    check("... but the limit still applies and screen readers still hear it", pg.get_by_label("Name tag text").get_attribute("maxlength") == "12" and field.locator("#qc-nick").count() == 1)

    pg.goto(BASE + "/dev/form?chars=long")
    ta = pg.locator("textarea#q-nick")
    check("long answers can have a limit too", ta.count() == 1 and ta.get_attribute("maxlength") == "12")

    pg.goto(BASE + "/dev/form")
    check("short answers without a limit are unchanged", pg.locator(".qf-count").count() == 0 and pg.locator("input.qf-in[maxlength]").count() == 0, pg.locator(".qf-count").count())

    m = b.new_page(viewport={"width": 360, "height": 800})
    m.goto(BASE + "/dev/form?chars=min")
    m.get_by_label("Name tag text").fill("Hi there")
    fb, cb = m.locator(".qf-field", has=m.get_by_label("Name tag text")).bounding_box(), m.locator(".qf-count").first.bounding_box()
    check("rule and counter fit on a phone", cb["x"] + cb["width"] <= fb["x"] + fb["width"] + 1 and m.evaluate("document.documentElement.scrollWidth") <= 360)
    m.locator(".qf-field", has=m.get_by_label("Name tag text")).screenshot(path="/tmp/chars-mobile.png")

    check("no page errors", not errors, errors)
    b.close()

print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
