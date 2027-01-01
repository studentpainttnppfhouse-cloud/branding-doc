#!/usr/bin/env python3
"""storyboard.png: one key frame per beat. argv: frames_dir out_png fonts_dir"""
import sys
from PIL import Image, ImageDraw, ImageFont

frames, out, fonts = sys.argv[1:4]
KEYS = [(1.25, "1 TEASE"), (2.42, "2 BURST"), (3.75, "3 HERO"), (5.5, "4 REVEAL"),
        (7.75, "5 TITLE"), (8.6, "6 BRANCH"), (10.0, "7 HOLD")]
PW, PH, G, HEAD = 405, 563, 24, 46
sheet = Image.new("RGB", (G + 4*(PW+G), G + 2*(HEAD+PH+G)), "#d6d6d6")
d = ImageDraw.Draw(sheet)
def font(s, w=700):
    f = ImageFont.truetype(fonts + "/Fredoka.ttf", s)
    f.set_variation_by_axes([w if a["name"] in (b"Weight", "Weight") else a["default"] for a in f.get_variation_axes()])
    return f
for i, (t, name) in enumerate(KEYS):
    x = G + (i % 4)*(PW+G); y = G + (i//4)*(HEAD+PH+G)
    d.text((x, y+6), f"{name}   @ {t:.2f}s", font=font(26), fill="#111111")
    im = Image.open(f"{frames}/f{round(t*24):04d}.png").convert("RGB").resize((PW, PH), Image.LANCZOS)
    sheet.paste(im, (x, y+HEAD))
x = G + 3*(PW+G); y = G + HEAD+PH+G + HEAD
d.rectangle([x, y, x+PW, y+PH], fill="#2b2b2b")
for j, line in enumerate(["HNY 2027", "wireframe v1", "", "12.0 s / 24 fps", "4:5 picture + notes", "one locked-off shot"]):
    d.text((x+36, y+140+j*48), line, font=font(38 if j < 2 else 28, 700 if j < 2 else 500), fill="#eeeeee")
sheet.save(out)
