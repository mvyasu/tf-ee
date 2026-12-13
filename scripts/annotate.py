#!/usr/bin/env python3
"""Draw numbered clue boxes on an artwork so every annotated image looks the same.

    python3 scripts/annotate.py annotations/POWERIS.json original.jpg annotated.jpg

The JSON file lists each clue's number, label, box in original pixels
(x0, y0, x1, y1) and which side of the box its label goes on:

    {"marks": [{"n": 1, "label": "Face of Caedmon", "box": [1980, 400, 2450, 790], "side": "above"}]}

Needs Pillow (pip install pillow).
"""
import json
import sys

from PIL import Image, ImageDraw, ImageFont

YELLOW = (255, 214, 0)
BLACK = (0, 0, 0)


def font(size):
    for path in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
        "/Library/Fonts/Arial Bold.ttf",
    ):
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            pass
    return ImageFont.load_default()


def main(spec_path, src, dst):
    spec = json.load(open(spec_path, encoding="utf-8"))
    im = Image.open(src).convert("RGB")
    scale = im.width / 3840  # sizes below are tuned for a 4K image
    d = ImageDraw.Draw(im)
    big, small = font(int(44 * scale)), font(int(34 * scale))
    r, line, pad, gap = int(34 * scale), max(2, int(6 * scale)), int(10 * scale), int(16 * scale)

    for m in spec["marks"]:
        x0, y0, x1, y1 = m["box"]
        d.rectangle((x0 - line, y0 - line, x1 + line, y1 + line), outline=YELLOW, width=line)
        side = m.get("side", "left")
        label = m["label"]
        lw = d.textlength(label, font=small)
        if side == "left":
            cx, cy = x0 - line - gap - r, (y0 + y1) // 2
            lx = cx - r - gap - lw
        elif side == "right":
            cx, cy = x1 + line + gap + r, (y0 + y1) // 2
            lx = cx + r + gap
        elif side == "below":
            cx, cy = x0 + r, y1 + line + gap + r
            lx = cx + r + gap
        else:  # above
            cx, cy = x0 + r, y0 - line - gap - r
            lx = cx + r + gap
        if lx + lw > im.width:  # keep labels on the image
            lx = cx - r - gap - lw
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=YELLOW)
        num = str(m["n"])
        nw = d.textlength(num, font=big)
        d.text((cx - nw / 2, cy - int(27 * scale)), num, font=big, fill=BLACK)
        d.rectangle((lx - pad, cy - r * 0.75, lx + lw + pad, cy + r * 0.75), fill=BLACK)
        d.text((lx, cy - int(20 * scale)), label, font=small, fill=YELLOW)

    im.save(dst, quality=92)


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
