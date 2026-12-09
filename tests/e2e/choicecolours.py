"""Browser tests for quick choice-button colours on the Questions tab (per option and for every option in a
question), and that they match Design's element styles.

  QTG_DEV_HARNESS=1 npm run build && QTG_DEV_HARNESS=1 npm start
  python3 tests/e2e/choicecolours.py
"""
import os, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get("APP_URL", "http://localhost:3000")
results = []

def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  -> {detail}"), flush=True)

def opt_style(pg, label, prop, picked=False):
    """Computed style of an option's button; picked=True checks it first and waits out the colour fade."""
    return pg.evaluate("""async ([label, prop, picked]) => {
      const o = [...document.querySelectorAll('.b-frame .qf-opt')].find(e => e.innerText.trim().startsWith(label));
      if (!o) return null;
      const inp = o.querySelector('input'), sp = o.querySelector('span'), was = inp.checked;
      if (picked !== was) { inp.checked = picked; }
      await new Promise(r => setTimeout(r, 450));
      const v = getComputedStyle(sp).getPropertyValue(prop);
      if (inp.checked !== was) { inp.checked = was; await new Promise(r => setTimeout(r, 450)); }
      return v; }""", [label, prop, picked])

def set_colour(scope, label, hexv):
    box = scope.get_by_role("textbox", name=label, exact=True)
    box.fill(hexv)

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1440, "height": 950})
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(BASE + "/dev/builder")
    pg.locator(".b-frame .qf-opt", has_text="Hoodie").first.click()
    row = pg.locator(".b-row.open")
    before_hoodie = opt_style(pg, "Hoodie", "background-color")

    row.get_by_role("button", name="Artwork, colours and style for Hoodie").click()
    opt = row.locator(".b-opt.open")
    check("each option has its own colours on the Questions tab", opt.get_by_role("group", name="Colours for Hoodie").count() == 1)
    set_colour(opt, "Button colour", "#FF0000"); pg.wait_for_timeout(250)
    check("the option's button colour changes in the preview", opt_style(pg, "Hoodie", "background-color") == "rgb(255, 0, 0)", opt_style(pg, "Hoodie", "background-color"))
    check("other options keep their colour", opt_style(pg, "T-shirt", "background-color") == before_hoodie)
    set_colour(opt, "Text colour", "#FFFFFF"); pg.wait_for_timeout(250)
    check("the option's text colour changes", opt_style(pg, "Hoodie", "color") == "rgb(255, 255, 255)")
    set_colour(opt, "Button colour when picked", "#00AA00"); set_colour(opt, "Text colour when picked", "#000000"); pg.wait_for_timeout(250)
    check("the picked look can have its own colours", opt_style(pg, "Hoodie", "background-color", True) == "rgb(0, 170, 0)" and opt_style(pg, "Hoodie", "color", True) == "rgb(0, 0, 0)",
          (opt_style(pg, "Hoodie", "background-color", True), opt_style(pg, "Hoodie", "color", True)))

    allq = row.locator("details.b-cc-all")
    allq.locator("summary").click()
    set_colour(allq, "Button colour", "#0000FF"); pg.wait_for_timeout(250)
    check("every option in the question can be coloured at once", opt_style(pg, "T-shirt", "background-color") == "rgb(0, 0, 255)")
    check("an option with its own colour keeps it", opt_style(pg, "Hoodie", "background-color") == "rgb(255, 0, 0)")

    # Same settings as Design
    pg.get_by_role("tab", name="Design").click(); pg.wait_for_timeout(300)
    pg.locator(".b-frame .qf-opt", has_text="Hoodie").first.click(); pg.wait_for_timeout(300)
    bgval = pg.locator(".dsec").get_by_role("textbox", name="Background colour colour code").first.input_value()
    check("Design shows the same colour", bgval.upper().startswith("#FF0000"), bgval)
    pg.get_by_role("tab", name="Questions").click(); pg.wait_for_timeout(300)

    pg.get_by_role("button", name="Undo", exact=True).click(); pg.wait_for_timeout(250)
    check("Undo takes back the last colour", opt_style(pg, "T-shirt", "background-color") == before_hoodie)
    pg.get_by_role("button", name="Redo", exact=True).click(); pg.wait_for_timeout(250)

    pg.locator(".b-frame .qf-opt", has_text="Hoodie").first.click()
    row = pg.locator(".b-row.open")
    row.get_by_role("button", name="Artwork, colours and style for Hoodie").click()
    row.locator(".b-opt.open").get_by_role("button", name="Use the form's colours").click(); pg.wait_for_timeout(250)
    check("an option can go back to the form's colours", opt_style(pg, "Hoodie", "background-color") == "rgb(0, 0, 255)", opt_style(pg, "Hoodie", "background-color"))
    check("no page errors", not errors, errors[:3])
    b.close()

print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
