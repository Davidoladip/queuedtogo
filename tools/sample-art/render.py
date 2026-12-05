import sys, os, importlib, io
sys.path.insert(0,'/tmp/art')
from playwright.sync_api import sync_playwright
from PIL import Image
OUT=sys.argv[1]; mods=sys.argv[2:]
os.makedirs(OUT,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page()
    for m in mods:
        A=importlib.import_module(m).ART
        for name,s in A.items():
            import re
            w,h=map(int,re.search(r"width='(\d+)' height='(\d+)'",s).groups())
            pg.set_viewport_size({"width":w,"height":h})
            pg.set_content(f"<html><body style='margin:0;background:transparent'>{s}</body></html>")
            png=pg.screenshot(omit_background=True, clip={"x":0,"y":0,"width":w,"height":h})
            im=Image.open(io.BytesIO(png)); im.save(f"{OUT}/{name}.webp","WEBP",quality=86,method=6)
            print(name, w,h, os.path.getsize(f"{OUT}/{name}.webp")//1024,"KB")
    b.close()
