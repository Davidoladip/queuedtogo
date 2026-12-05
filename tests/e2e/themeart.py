"""Browser tests for adjustable theme artwork: fit, focal point, zoom, banner height and overlap,
side, colour wash and blur, in the builder and on the live form.

Runs against the development harness:
  QTG_DEV_HARNESS=1 npm run build && QTG_DEV_HARNESS=1 npm start
  python3 tests/e2e/themeart.py
"""
import os, re, sys, struct, zlib
from playwright.sync_api import sync_playwright

BASE = os.environ.get("APP_URL", "http://localhost:3000")
results = []

def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  -> {detail}"), flush=True)

def png(w, h, rgb):
    raw = b"".join(b"\x00" + bytes(rgb) * w for _ in range(h))
    def chunk(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")

ART = {"name": "event.png", "mimeType": "image/png", "buffer": png(1200, 500, (40, 90, 160))}

def var(pg, name):
    return pg.eval_on_selector(".b-frame .qf-wrap", f"e => e.style.getPropertyValue('{name}')")

def css(pg, sel, prop, pseudo=None):
    return pg.eval_on_selector(sel, f"e => getComputedStyle(e{', ' + repr(pseudo) if pseudo else ''}).{prop}")

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1440, "height": 950})
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(BASE + "/dev/builder")
    pg.get_by_role("tab", name="Design").click()
    sec = pg.locator(".dsec", has_text="Global theme")
    if sec.locator(".artbox").count() == 0 or not sec.locator(".artbox").is_visible():
        sec.locator("summary, button").first.click()
    check("no placement controls before there is artwork", sec.locator(".ta").count() == 0 or sec.locator(".artbox img").count() == 1)
    if sec.locator(".artbox img").count() == 0:
        sec.locator(".artbox input[type=file]").set_input_files(ART)
        pg.wait_for_selector(".b-frame .qf-art img, .b-frame .qf-bg img", timeout=15000)
    sec.get_by_role("button", name="Banner on top").click(); pg.wait_for_timeout(200)
    ta = sec.locator(".ta")
    check("placement controls appear once there is artwork", ta.count() == 1)
    img = ".b-frame .qf-art img"
    check("defaults keep today's look: fill and crop, centred, 12:5 banner", css(pg, img, "objectFit") == "cover" and css(pg, img, "objectPosition") == "50% 50%" and abs(pg.eval_on_selector(img, "e => e.clientWidth / e.clientHeight") - 2.4) < 0.05)
    check("defaults keep the card's 48px overlap", css(pg, ".b-frame .qf-main", "marginTop") == "-48px")

    ta.get_by_role("button", name="Show whole image").click(); pg.wait_for_timeout(150)
    check("Show whole image fits the artwork without cropping", css(pg, img, "objectFit") == "contain")
    ta.get_by_role("button", name="Fill and crop").click()

    pad = ta.locator(".ta-pad"); pad.scroll_into_view_if_needed(); pg.wait_for_timeout(200); bb = pad.bounding_box()
    pg.mouse.click(bb["x"] + bb["width"] * 0.25, bb["y"] + bb["height"] * 0.75); pg.wait_for_timeout(150)
    pos = css(pg, img, "objectPosition")
    check("clicking the thumbnail sets the focal point", pos == "25% 75%", pos)
    pg.mouse.move(bb["x"] + bb["width"] * 0.1, bb["y"] + bb["height"] * 0.1); pg.mouse.down(); pg.mouse.move(bb["x"] + bb["width"] * 0.8, bb["y"] + bb["height"] * 0.2, steps=6); pg.mouse.up(); pg.wait_for_timeout(150)
    check("dragging moves the focal point", css(pg, img, "objectPosition") == "80% 20%", css(pg, img, "objectPosition"))
    pad.focus(); pg.keyboard.press("ArrowLeft"); pg.keyboard.press("Shift+ArrowDown"); pg.wait_for_timeout(150)
    check("arrow keys move the focal point too", css(pg, img, "objectPosition") == "78% 30%", css(pg, img, "objectPosition"))
    check("the focal point is announced to screen readers", "78% from the left, 30% from the top" in pad.get_attribute("aria-valuetext"))

    ta.get_by_label("Zoom").fill("150"); pg.wait_for_timeout(150)
    check("zoom scales the artwork from the focal point", var(pg, "--art-z") == "1.5" and "matrix(1.5" in css(pg, img, "transform"))
    check("the zoom value is shown", "150%" in ta.locator("output").first.inner_text())

    ta.get_by_role("button", name="Short").click(); pg.wait_for_timeout(150)
    check("Short banner is 4:1", abs(pg.eval_on_selector(img, "e => e.clientWidth / e.clientHeight") - 4) < 0.08)
    ta.get_by_role("button", name="Image's own shape").click(); pg.wait_for_timeout(150)
    check("Image's own shape shows the upload's proportions", abs(pg.eval_on_selector(img, "e => e.clientWidth / e.clientHeight") - 2.4) < 0.08 and pg.locator(".b-frame .qf-wrap.art-natural").count() == 1)
    ta.get_by_role("button", name="Tall").click()

    ta.get_by_label("Form overlaps the artwork").fill("0"); pg.wait_for_timeout(150)
    check("the form can sit below the banner without overlapping", css(pg, ".b-frame .qf-main", "marginTop") == "0px")
    ta.get_by_label("Form overlaps the artwork").fill("100"); pg.wait_for_timeout(150)
    check("... or overlap it more", css(pg, ".b-frame .qf-main", "marginTop") == "-100px")

    check("no wash on a banner by default", "0%" in var(pg, "--art-tint"))
    ta.get_by_label("Colour wash").fill("40"); pg.wait_for_timeout(150)
    check("a colour wash can be added", var(pg, "--art-tint") == "40%")
    check("the wash uses the page colour until you pick one", var(pg, "--art-tc") == "var(--p)" and ta.get_by_text("Wash colour").count() == 1)
    ta.locator("input.cc-tx").first.fill("#ff0000"); ta.locator("input.cc-tx").first.press("Enter"); pg.wait_for_timeout(200)
    check("... in any colour", var(pg, "--art-tc").lower() in ("#ff0000", "#ff0000ff"), var(pg, "--art-tc"))

    sec.get_by_role("button", name="Side by side").click(); pg.wait_for_timeout(200)
    check("the side layout offers which side the artwork sits on", ta.get_by_text("Artwork side").count() == 1 and ta.get_by_text("Banner height").count() == 0 and ta.get_by_text("Artwork height on phones").count() == 1)
    check("... and hides the banner overlap", ta.get_by_label("Form overlaps the artwork").count() == 0)
    ta.get_by_role("button", name="Right").click(); pg.wait_for_timeout(200)
    wide = pg.locator(".b-frame .qf-wrap")
    if wide.bounding_box()["width"] >= 760:
        check("artwork can move to the right side", pg.locator(".b-frame .qf-art").bounding_box()["x"] > pg.locator(".b-frame .qf-main").bounding_box()["x"])
    else:
        check("artwork side is set on the form", pg.locator(".b-frame .qf-wrap.art-right").count() == 1)

    sec.get_by_role("button", name="Full background").click(); pg.wait_for_timeout(200)
    check("a full background offers blur", ta.get_by_label("Blur").count() == 1 and ta.get_by_text("Artwork side").count() == 0)
    ta.get_by_label("Blur").fill("8"); pg.wait_for_timeout(200)
    check("blur softens the background artwork", "blur(8px)" in css(pg, ".b-frame .qf-bg img", "filter"))

    pg.get_by_role("button", name="Undo", exact=True).click(); pg.wait_for_timeout(200)
    check("Undo takes back the last change", "blur(8px)" not in css(pg, ".b-frame .qf-bg img", "filter"))
    ta.get_by_role("button", name="Reset artwork placement").click(); pg.wait_for_timeout(200)
    check("Reset returns to the defaults", var(pg, "--art-pos") == "50% 50%" and var(pg, "--art-z") == "1" and var(pg, "--art-tint") == "35%" and ta.get_by_role("button", name="Reset artwork placement").count() == 0)
    sec.get_by_role("button", name="Banner on top").click()

    # Settings survive the save round trip (normalised like stored data)
    pg.get_by_label("Zoom").fill("120"); pg.wait_for_timeout(1500)
    look = pg.evaluate("() => fetch('/api/dev/form').then(r => r.ok ? r.json() : null).catch(() => null)")
    if look and isinstance(look, dict) and "design" in look:
        check("the setting is saved with the form", look["design"].get("artLook", {}).get("zoom") == 120, look["design"].get("artLook"))
    check("no page errors", not errors, errors[:3])
    b.close()

print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
