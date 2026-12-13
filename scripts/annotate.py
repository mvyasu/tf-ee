#!/usr/bin/env python3
"""Draw an annotated artwork in the house style used by the existing
annotated images: thin yellow boxes and connector lines, bold italic yellow
titles with smaller italic notes, and a zoomed, decoded view of each clue.

    python3 scripts/annotate.py annotations/POWERIS.json original.jpg annotated.jpg [steps_dir]

With steps_dir, each clue's decoded view is also saved there as
<steps>-<NN>.png (prefix from "steps" in the JSON), for the clue pages.

JSON layout (pixel values are for a 3840 x 2160 image and scale with it):
  title     file name shown at the top        subtitle  optional line under it
  header_at [x, y] of the file name
  steps     prefix for steps images
  marks: [{
    n        clue number (must match `number` on the clue page)
    title    short name, drawn in capitals
    note     list of short lines under the title
    box      [x0, y0, x1, y1] around the clue in the original
    inset    {"at": [x, y], "width": w,          where the decoded view goes
              "enhance": "stretch" | "local" | "highpass" | "columns" | "equalize" | "none",
              "channel": "R" | "G" | "B" | "L", "radius": 12, "rows": 1,
              "text": "above" | "right" | "left"} where the title goes
  }]

Needs Pillow and NumPy (pip install pillow numpy). Fonts (Barlow, OFL) are
downloaded once into ~/.cache/tf-ee-fonts.
"""
import json
import os
import sys
import urllib.request

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

YELLOW = (247, 187, 43)
FONT_URL = "https://raw.githubusercontent.com/google/fonts/main/ofl/{}/{}.ttf"
FONTS = {"title": ("barlow", "Barlow-BoldItalic"), "note": ("barlowcondensed", "BarlowCondensed-MediumItalic")}


def font(kind, size):
    folder, name = FONTS[kind]
    cache = os.path.expanduser("~/.cache/tf-ee-fonts")
    path = os.path.join(cache, name + ".ttf")
    if not os.path.exists(path):
        os.makedirs(cache, exist_ok=True)
        try:
            urllib.request.urlretrieve(FONT_URL.format(folder, name), path)
        except OSError:
            return ImageFont.load_default(size)
    return ImageFont.truetype(path, size)


def stretch(a, lo_p=1, hi_p=99.5):
    lo, hi = np.percentile(a, lo_p), np.percentile(a, hi_p)
    return Image.fromarray(np.clip((a - lo) / (hi - lo + 1e-6) * 255, 0, 255).astype(np.uint8))


def enhance(crop, mode, channel, radius=12):
    if mode == "none":
        return crop
    g = crop.convert("L") if channel == "L" else crop.split()["RGB".index(channel)]
    a = np.asarray(g).astype(float)
    if mode == "stretch":
        g = stretch(a)
    elif mode == "local":  # remove the glow behind faint marks
        bg = np.asarray(g.filter(ImageFilter.GaussianBlur(radius=radius))).astype(float)
        g = stretch(a - bg)
    elif mode == "highpass":  # flatten row and slow left-to-right glow, keep thin marks like digits
        a = a - a.mean(axis=1, keepdims=True)
        k = radius * 2 + 1
        pad = np.pad(a, ((0, 0), (radius, radius)), mode="edge")
        cs = np.concatenate([np.zeros((a.shape[0], 1)), np.cumsum(pad, axis=1)], axis=1)
        g = stretch(a - (cs[:, k:] - cs[:, :-k]) / k, 2, 98)
    elif mode == "columns":
        g = stretch(a - a.mean(axis=0, keepdims=True))
    elif mode == "equalize":
        g = ImageOps.equalize(ImageOps.autocontrast(g, cutoff=0.5))
    return g.convert("RGB")


def stack_rows(img, rows, gap):
    if rows <= 1:
        return img
    w = -(-img.width // rows)
    out = Image.new("RGB", (w, img.height * rows + gap * (rows - 1)), YELLOW)
    for i in range(rows):
        out.paste(img.crop((i * w, 0, min((i + 1) * w, img.width), img.height)), (0, i * (img.height + gap)))
    return out


def lines_of(title, notes, tf, nf, upper=True):
    return [(title.upper() if upper else title, tf, 1.12)] + [(n, nf, 1.2) for n in notes]


def measure(d, lines):
    return max(d.textlength(t, font=f) for t, f, _ in lines), sum(int(f.size * k) for _, f, k in lines)


def text_block(d, x, y, lines, align="left"):
    w, _ = measure(d, lines)
    for t, f, k in lines:
        tw = d.textlength(t, font=f)
        d.text((x if align == "left" else x + w - tw, y), t, font=f, fill=YELLOW)
        y += int(f.size * k)


def main(spec_path, src, dst, steps_dir=None):
    spec = json.load(open(spec_path, encoding="utf-8"))
    im = Image.open(src).convert("RGB")
    clean = im.copy()  # decoded views are cut from the untouched image
    s = im.width / 3840
    d = ImageDraw.Draw(im)
    line = max(2, round(4 * s))
    gap = round(14 * s)
    r = round(6 * s)
    tf, nf = font("title", round(58 * s)), font("note", round(40 * s))

    if spec.get("title"):
        hx, hy = (round(v * s) for v in spec.get("header_at", [80, 50]))
        text_block(d, hx, hy, lines_of(spec["title"], [spec["subtitle"]] if spec.get("subtitle") else [],
                                       font("title", round(72 * s)), nf, upper=False))

    for m in spec["marks"]:
        x0, y0, x1, y1 = m["box"]
        d.rounded_rectangle((x0 - line, y0 - line, x1 + line, y1 + line), radius=r, outline=YELLOW, width=line)
        inset = m.get("inset")
        if not inset:
            continue
        crop = enhance(clean.crop((x0, y0, x1, y1)), inset.get("enhance", "stretch"),
                       inset.get("channel", "L"), inset.get("radius", 12))
        crop = stack_rows(crop, inset.get("rows", 1), max(1, round(crop.height * 0.08)))
        if steps_dir:
            step = crop.resize((crop.width * 2, crop.height * 2), Image.LANCZOS) if crop.width < 1200 else crop
            step.save(f"{steps_dir}/{spec.get('steps', 'clue')}-{m['n']:02d}.png")
        w = round(inset["width"] * s)
        h = round(crop.height * w / crop.width)
        crop = crop.resize((w, h), Image.LANCZOS)
        ix, iy = (round(v * s) for v in inset["at"])

        # connector from the clue's box to the nearest side of the decoded view
        if ix > x1:
            seg = (x1 + line, min(max(iy + h // 2, y0), y1), ix - line, iy + h // 2)
        elif ix + w < x0:
            seg = (x0 - line, min(max(iy + h // 2, y0), y1), ix + w + line, iy + h // 2)
        else:
            bx = min(max(ix + w // 2, x0), x1)
            seg = (bx, y1 + line, bx, iy - line) if iy > y1 else (bx, y0 - line, bx, iy + h + line)
        d.line(seg, fill=YELLOW, width=line)

        im.paste(crop, (ix, iy))
        d.rounded_rectangle((ix - line, iy - line, ix + w + line - 1, iy + h + line - 1), radius=r, outline=YELLOW, width=line)

        lines = lines_of(m["title"], m.get("note", []), tf, nf)
        tw, th = measure(d, lines)
        where = inset.get("text", "above")
        if where == "above":
            text_block(d, ix, iy - gap - th, lines)
        elif where == "right":
            text_block(d, ix + w + gap * 2, iy - round(8 * s), lines)
        else:
            text_block(d, ix - gap * 2 - tw, iy - round(8 * s), lines, align="right")

    im.save(dst, quality=92)


if __name__ == "__main__":
    if len(sys.argv) not in (4, 5):
        sys.exit(__doc__)
    main(*sys.argv[1:])
