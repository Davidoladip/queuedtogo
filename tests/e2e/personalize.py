"""Live personalization preview and production files.

Builder: switch on the live preview for a text question, use item photos or one uploaded photo, draw the
lettering area, pick a font and look. Form: the preview follows the item, text and thread colour as the
customer answers. Order page: the lettering's SVG, DST, PES and JEF files download (and, when pyembroidery is
installed, are read back to check their stitches and size).

  QTG_DEV_HARNESS=1 npm run build && QTG_DEV_HARNESS=1 npm start
  python3 tests/e2e/personalize.py
"""
import os, sys, struct, zlib, tempfile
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

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1440, "height": 950})
    pg.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(status=200, content_type="text/css", body=""))
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))

    # ---- Builder
    pg.goto(BASE + "/dev/builder")
    pg.locator(".b-frame [data-kind=label]", has_text="Anything else?").first.click()
    row = pg.locator(".b-row.open")
    row.get_by_text("Live preview on a mock-up").click(); pg.wait_for_timeout(300)
    check("a text question can show a live preview on a mock-up", row.get_by_label("Item photos come from").count() == 1)
    check("it offers the form's choice questions as the items", "What would you like?" in row.get_by_label("Item photos come from").inner_text())
    check("... and says when those options need photos", row.get_by_text("Add a photo of each item").count() == 1)
    # Items whose options have no photos yet: each item's photo can be added right here
    up = row.locator(".b-mock-area label.btn", has_text="Upload photo of")
    check("each item without a photo gets an upload button", up.count() == 1, up.all_inner_texts())
    first_item = row.locator(".b-mock-items [role=tab]").first.inner_text().strip()
    up.locator("input[type=file]").set_input_files({"name": "item.png", "mimeType": "image/png", "buffer": png(500, 500, (200, 60, 60))})
    pg.wait_for_selector(".b-mock-pad img", timeout=15000)
    check("the uploaded photo becomes that item's mock-up", row.locator(".b-mock-items [role=tab]").first.locator("img").count() == 1)
    check("... and the button now offers to replace it", row.locator(".b-mock-area label.btn", has_text=f"Replace photo of").count() == 1)
    check("... and that option's button on the form shows the photo too", pg.locator(".b-frame .qf-opt-c img").count() >= 1)
    check("the 'needs photos' note goes once one item has a photo", row.get_by_text("Add a photo of each item").count() == 0)
    # A thread colour fixed for one item
    ic = row.locator(".b-mock-itemcol")
    check("each item can keep its own thread colour", ic.locator("select").count() == 3)
    ic.locator("select").first.select_option(label="Always one colour"); pg.wait_for_timeout(200)
    ic.get_by_label(f"{first_item} colour", exact=True).fill("#FFFFFF"); ic.get_by_label(f"{first_item} colour", exact=True).press("Enter"); pg.wait_for_timeout(400)
    col = pg.locator(".b-frame .qf-mock-text").evaluate("e => getComputedStyle(e).color")
    check("... and the preview uses it on that item", col == "rgb(255, 255, 255)", col)
    ic.locator("select").first.select_option(index=0); pg.wait_for_timeout(300)
    col = pg.locator(".b-frame .qf-mock-text").evaluate("e => getComputedStyle(e).color")
    check("... and can go back to the shared colour", col != "rgb(255, 255, 255)", col)
    row.get_by_label("Item photos come from").select_option(label="One mock-up photo")
    row.locator(".b-mock input[type=file]").set_input_files({"name": "tote.png", "mimeType": "image/png", "buffer": png(600, 400, (230, 222, 205))})
    pg.wait_for_selector(".b-mock-pad img", timeout=15000)
    check("one uploaded photo works as the mock-up", pg.locator(".b-frame .qf-mock img").count() == 1)
    pad = row.locator(".b-mock-pad"); pad.scroll_into_view_if_needed(); bb = pad.bounding_box()
    pg.mouse.move(bb["x"] + bb["width"] * 0.2, bb["y"] + bb["height"] * 0.3); pg.mouse.down()
    pg.mouse.move(bb["x"] + bb["width"] * 0.6, bb["y"] + bb["height"] * 0.5, steps=5); pg.mouse.up(); pg.wait_for_timeout(300)
    box = pg.locator(".b-frame .qf-mock-box").evaluate("e => [e.style.left, e.style.top, e.style.width, e.style.height]")
    check("drawing on the photo sets where the lettering goes", [round(float(v[:-1])) for v in box] == [20, 30, 40, 20], box)
    pad.focus(); pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(200)
    check("arrow keys move the area", pg.locator(".b-frame .qf-mock-box").evaluate("e => e.style.left") == "22%")
    row.locator(".b-mock").get_by_label("Font").last.select_option(label="Graduate (college block)"); pg.wait_for_timeout(300)
    check("the lettering font can be set", "Graduate" in pg.locator(".b-frame .qf-mock-text").evaluate("e => e.style.fontFamily"))
    row.locator(".b-mock").get_by_role("radio", name="Engraving").click(); pg.wait_for_timeout(200)
    check("the look can be engraving", pg.locator(".b-frame .qf-mock").get_attribute("data-look") == "engrave")
    check("the builder preview shows sample lettering", pg.locator(".b-frame .qf-mock-text").inner_text().strip() != "")
    row.locator(".b-mock").get_by_label("Lettering height in embroidery files").fill("30"); pg.wait_for_timeout(200)
    pg.get_by_role("button", name="Undo", exact=True).click(); pg.wait_for_timeout(200)
    check("changes undo", row.locator(".b-mock").get_by_label("Lettering height in embroidery files").input_value() != "30")

    # ---- Live form (holiday sample: keepsakes with photos, name, thread colour)
    pg.goto(BASE + "/demo/sample/holiday?view=form")
    mock = pg.locator(".qf-mock")
    check("before an item is chosen the preview asks for one", mock.get_by_text("Choose an item").count() == 1)
    pg.locator(".qf-opt", has_text="Knit stocking").click()
    pg.get_by_label("Name to add").fill("Theo"); pg.locator('.qf-sw input[value^="Berry red"]').check(force=True); pg.wait_for_timeout(500)
    check("the preview shows the chosen item", "holiday-stocking" in mock.locator("img").get_attribute("src"))
    check("... with the text as it's typed", mock.locator(".qf-mock-text").inner_text().strip() == "Theo")
    check("... in the chosen thread colour", mock.locator(".qf-mock-text").evaluate("e => e.style.color") == "rgb(200, 56, 46)")
    check("... in the lettering font", "Great Vibes" in mock.locator(".qf-mock-text").evaluate("e => e.style.fontFamily"))
    pg.locator(".qf-opt", has_text="Enamel mug").click(); pg.wait_for_timeout(300)
    check("switching items moves the lettering to the new item", "holiday-mug" in mock.locator("img").get_attribute("src") and mock.locator(".qf-mock-box").evaluate("e => e.style.top") == "62%")
    check("the preview describes itself for screen readers", 'Preview of "Theo" on the Enamel mug' == mock.locator("[role=img]").get_attribute("aria-label"))

    # ---- Order page: production files
    pg.goto(BASE + "/dev/board/00000000-0000-4000-8c00-000000000001")
    panel = pg.locator(".jp-files")
    check("the order page has the personalization files", panel.count() == 1 and panel.get_by_role("link", name="DST").count() == 1)
    check("it shows the lettering, font, thread and size", all(t in panel.inner_text() for t in ["Great Vibes", "20 mm", "#"]))
    check("the preview is the lettering", panel.locator(".jp-file-prev img").get_attribute("src").startswith("data:image/svg+xml"))
    check("it says to test-sew first", "Test-sew" in panel.inner_text())
    got = {}
    for fmt in ["svg", "dst", "pes", "jef"]:
        href = panel.get_by_role("link", name=fmt.upper()).get_attribute("href")
        r = pg.request.get(BASE + href)
        got[fmt] = r.body()
        disp = r.headers.get("content-disposition", "")
        check(f"{fmt.upper()} downloads as a file named for the order", r.status == 200 and disp.startswith("attachment;") and f".{fmt}\"" in disp and "QTG-" in disp, (r.status, disp))
    check("the SVG is the lettering in millimetres", got["svg"].startswith(b"<?xml") and b'mm"' in got["svg"] and b"<path" in got["svg"])
    check("an unknown file type is refused", pg.request.get(BASE + "/dev/board/00000000-0000-4000-8c00-000000000001/files/exe").status == 404)
    try:
        import pyembroidery as pe
        sizes = []
        for fmt in ["dst", "pes", "jef"]:
            fd, path = tempfile.mkstemp(suffix="." + fmt); os.write(fd, got[fmt]); os.close(fd)
            pat = pe.read(path); os.unlink(path)
            st = sum(1 for s in pat.stitches if s[2] == pe.STITCH)
            bx = pat.bounds(); sizes.append((st, round(bx[2] - bx[0]), round(bx[3] - bx[1])))
        check("embroidery software reads all three with the same stitches and size", len(set(sizes)) == 1 and sizes[0][0] > 200 and 150 < sizes[0][2] < 400, sizes)
    except ImportError:
        print("(pyembroidery not installed: skipped reading the stitch files back)")
    check("no page errors", not errors, errors[:3])
    b.close()

print(f"{sum(results)}/{len(results)} passed")
sys.exit(0 if all(results) else 1)
