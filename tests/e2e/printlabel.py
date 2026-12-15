"""4×6 label printing: one order prints exactly one label (no blank second page), long orders shrink to fit,
and the submissions page's Print button opens that order's ticket in a print window that prints and closes itself."""
import io, os, sys
from playwright.sync_api import sync_playwright
from pypdf import PdfReader

BASE = os.environ.get("APP_URL", "http://localhost:3000")
results = []

def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  -> {detail}"))

def pdf_pages(pg):
    r = PdfReader(io.BytesIO(pg.pdf(prefer_css_page_size=True, print_background=True)))
    return len(r.pages), [round(float(x)) for x in r.pages[0].mediabox[2:]], [len(pp.extract_text().strip()) for pp in r.pages]

# Every frame (the hidden print frame too) records print() instead of opening a dialog.
STUB = "window.__printed = 0; window.print = () => { window.__printed++; window.notePrint && window.notePrint(location.href, document.querySelectorAll('.qe-ticket').length); window.dispatchEvent(new Event('beforeprint')); setTimeout(() => window.dispatchEvent(new Event('afterprint')), 50); };"

with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(); c.add_init_script(STUB)
    printed = []
    c.expose_function("notePrint", lambda url, n: printed.append((url, n)))
    pg = c.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))

    pg.goto(BASE + "/dev/submissions"); pg.wait_for_selector("td.sub-print button")
    buttons = pg.locator("td.sub-print button")
    check("each order row has a Print button (rows without an order don't)", buttons.count() == 2 and pg.locator("tbody tr").count() == 3, buttons.count())
    html = pg.content()
    ids = [x.split("ids=")[1].split("&")[0][:36] for x in html.split('"') if "ids=" in x] or []

    # The print page itself: page count and size
    pg2 = c.new_page()
    pg2.goto(BASE + "/dev/event/print?kind=tickets"); pg2.wait_for_timeout(900)
    n = pg2.locator(".qe-ticket").count()
    pages, size, text = pdf_pages(pg2)
    check("several tickets print one 4×6 page each, with no blank page after", pages == n and size == [288, 432] and all(text), (pages, n, size, text))
    jid = pg2.evaluate("document.querySelector('.qe-ticket') ? null : null")
    pg2.goto(BASE + "/dev/event/print?kind=tickets&ids=00000000-0000-4000-8c00-000000000001"); pg2.wait_for_timeout(900)
    pages, size, text = pdf_pages(pg2)
    check("one order prints exactly one 4×6 label", pages == 1 and size == [288, 432] and text[0] > 0, (pages, size, text))
    edge = pg2.evaluate("""(() => { const t = document.querySelector('.qe-ticket').getBoundingClientRect();
      let l = 1e9, r = 1e9; for (const e of document.querySelectorAll('.qe-ticket dt, .qe-ticket dd, .qe-ticket .num, .qe-ticket .who, .qe-ticket .biz')) {
        const b = e.getBoundingClientRect(); l = Math.min(l, b.left - t.left); r = Math.min(r, t.right - b.right); }
      return [Math.round(l), Math.round(r)] })()""")
    check("no text sits closer than 0.3 in to the label's left or right edge", edge[0] >= 28 and edge[1] >= 28, edge)
    check("... and the ticket is exactly 4×6 in", pg2.evaluate("(() => { const r = document.querySelector('.qe-ticket').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)] })()") == [384, 576])

    # A long order: its text shrinks so it still fits on its one label
    pg2.evaluate("""() => { const dl = document.querySelector('.qe-ticket dl');
      for (let i = 0; i < 14; i++) dl.insertAdjacentHTML('beforeend', `<dt>Question ${i}</dt><dd>A fairly long answer to question ${i}, to fill the label</dd>`); }""")
    pg2.evaluate("window.dispatchEvent(new Event('beforeprint'))")
    fit = float(pg2.evaluate("getComputedStyle(document.querySelector('.qe-ticket')).getPropertyValue('--fit')") or 1)
    fits = pg2.evaluate("(() => { const t = document.querySelector('.qe-ticket'); return t.scrollHeight <= t.clientHeight + 1 })()")
    pages, _, _ = pdf_pages(pg2)
    check("a long order shrinks its text to fit its one label", fit < 1 and fits and pages == 1, (fit, fits, pages))

    pg2.goto(BASE + "/dev/event/print?kind=labels"); pg2.wait_for_timeout(600)
    pages, size, _ = pdf_pages(pg2)
    check("the Avery label sheet still prints on one Letter page", pages == 1 and size == [612, 792], (pages, size))
    pg2.close()

    # Quick print from the submissions page
    first = buttons.first
    with c.expect_page() as pop_info:
        first.click()
    pop = pop_info.value
    pop.wait_for_load_state()
    check("Print opens the order's ticket in a print window", "auto=1" in pop.url and "ids=" in pop.url, pop.url)
    for _ in range(50):
        if printed: break
        pg.wait_for_timeout(200)
    check("... the print dialog opens with just that ticket", len(printed) == 1 and printed[0][1] == 1 and "auto=1" in printed[0][0], printed)
    check("... you stay on the submissions page", pg.url.endswith("/dev/submissions"))
    pg.wait_for_timeout(1500)
    check("... the print window closes itself after printing", pop.is_closed())
    check("... and the button is ready again", first.inner_text().strip() == "Print" and first.is_enabled(), first.inner_text())
    check("no page errors", not errors, errors[:3])
    b.close()

print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
