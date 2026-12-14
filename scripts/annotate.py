#!/usr/bin/env python3
"""Draw an annotated artwork: each clue's decoded view is pasted over the
spot where it is, framed in yellow, with a short label saying what it reads as.

    python3 scripts/annotate.py annotations/POWERIS.json original.jpg annotated.jpg [steps_dir]

With steps_dir, each clue's decoded view is also saved there as
<steps>-<NN>.png (prefix from "steps" in the JSON), for the clue pages.

JSON layout (pixel values are for a 3840 x 2160 image and scale with it):
  artwork   file name
  file_name_clue  optional {"n": 1, "at": [x, y], "notes": [...]}: draw the file
            name at the top, numbered like a clue. Only when the name is a clue.
  steps     prefix for steps images
  marks: [{
    n        clue number (must match `number` on the clue page)
    part     optional suffix such as "a" when one clue has several marks
    box      [x0, y0, x1, y1] around the clue in the original
    enhance  how to decode it: "stretch" | "local" | "highpass" | "columns" | "threshold" | "bumps" | "equalize" | "none"
    channel  "R" | "G" | "B" | "L"; radius is the blur for local/highpass, the cut-off for threshold,
             or the line width for bumps; level is the brightness cut-off for bumps
    zoom     optional {"at": [x, y], "width": w, "rows": 1}: a bigger copy for tiny clues
    label    {"text": "what it reads as", "notes": [...], "side": "above" | "below" | "left" | "right"}
  }]
The decoded view is pasted right over the clue, so the image shows both where
it is and what it looks like. The label goes beside the zoom if there is one.

Needs Pillow and NumPy (pip install pillow numpy). Fonts (Barlow, and Saira for the numbers like the site; OFL) are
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
FONTS = {
    "title": ("barlow", "Barlow-BoldItalic"),
    "note": ("barlowcondensed", "BarlowCondensed-MediumItalic"),
    "number": ("saira", "Saira%5Bwdth,wght%5D"),  # the site's heading font
}


def font(kind, size):
    folder, name = FONTS[kind]
    cache = os.path.expanduser("~/.cache/tf-ee-fonts")
    path = os.path.join(cache, name.split("%")[0] + ".ttf")
    if not os.path.exists(path):
        os.makedirs(cache, exist_ok=True)
        try:
            urllib.request.urlretrieve(FONT_URL.format(folder, name), path)
        except OSError:
            return ImageFont.load_default(size)
    f = ImageFont.truetype(path, size)
    if kind == "number":
        f.set_variation_by_axes([700, 100])  # Bold, normal width, as on the site
    return f


def stretch(a, lo_p=1, hi_p=99.5):
    lo, hi = np.percentile(a, lo_p), np.percentile(a, hi_p)
    return Image.fromarray(np.clip((a - lo) / (hi - lo + 1e-6) * 255, 0, 255).astype(np.uint8))


def enhance(crop, mode, channel, radius=12, level=100):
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
    elif mode == "threshold":  # hard black and white at `radius` brightness, for pixel-exact shapes
        g = Image.fromarray(np.where(a > radius, 255, 0).astype(np.uint8))
    elif mode == "bumps":  # marks stuck to a thin line: per row, the first `radius` bright pixels are the line (dimmed), the rest are the marks (white)
        bright = a > level
        out = np.zeros_like(a)
        for y in range(a.shape[0]):
            xs = np.nonzero(bright[y])[0]
            out[y, xs[:radius]] = 70
            out[y, xs[radius:]] = 255
        g = Image.fromarray(out.astype(np.uint8))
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
    # the title line is tall enough for the number circle beside it
    return [(title.upper() if upper else title, tf, 1.32)] + [(n, nf, 1.2) for n in notes]


def badge_size(lines):
    return round(lines[0][1].size * 1.45)


def measure(d, lines, n=None):
    w = max(d.textlength(t, font=f) for t, f, _ in lines)
    if n is not None:
        b = badge_size(lines)
        w += b + b // 4
    return w, sum(int(f.size * k) for _, f, k in lines)


def text_block(d, x, y, lines, align="left", n=None):
    """Title and notes, with the clue number in a yellow circle just before the title."""
    w, _ = measure(d, lines, n)
    if n is not None:
        b = badge_size(lines)
        tf = lines[0][1]
        if align == "left":
            bx = x
            x, w = x + b + b // 4, w - b - b // 4
        else:  # right-aligned: the circle hugs the title, not the widest line
            bx = x + w - d.textlength(lines[0][0], font=tf) - b - b // 4
        cy = y + round(tf.size * 0.66)
        d.ellipse((bx, cy - b // 2, bx + b, cy + b // 2), fill=YELLOW)
        d.text((bx + b / 2, cy), str(n), font=font("number", round(b * 0.72)), fill=(0, 0, 0), anchor="mm")
    for t, f, k in lines:
        tw = d.textlength(t, font=f)
        d.text((x if align == "left" else x + w - tw, y), t, font=f, fill=YELLOW)
        y += int(f.size * k)


def place_text(d, rect, side, lines, gap, n=None):
    """Put a text block on one side of rect (x0, y0, x1, y1)."""
    x0, y0, x1, y1 = rect
    tw, th = measure(d, lines, n)
    if side == "above":
        text_block(d, x0, y0 - gap - th, lines, n=n)
    elif side == "below":
        text_block(d, x0, y1 + gap, lines, n=n)
    elif side == "right":
        text_block(d, x1 + gap * 2, (y0 + y1 - th) // 2, lines, n=n)
    else:
        text_block(d, x0 - gap * 2 - tw, (y0 + y1 - th) // 2, lines, align="right", n=n)


def connect(d, a, b, line):
    """Line from the side of rect a that faces rect b, to b."""
    ax0, ay0, ax1, ay1 = a
    bx0, by0, bx1, by1 = b
    if bx0 > ax1:
        my = (max(ay0, by0) + min(ay1, by1)) // 2 if max(ay0, by0) < min(ay1, by1) else None
        seg = (ax1, my or (ay0 + ay1) // 2, bx0, my or (by0 + by1) // 2)
    elif bx1 < ax0:
        my = (max(ay0, by0) + min(ay1, by1)) // 2 if max(ay0, by0) < min(ay1, by1) else None
        seg = (ax0, my or (ay0 + ay1) // 2, bx1, my or (by0 + by1) // 2)
    else:
        mx = (max(ax0, bx0) + min(ax1, bx1)) // 2
        seg = (mx, ay0, mx, by1) if by1 < ay0 else (mx, ay1, mx, by0)
    d.line(seg, fill=YELLOW, width=line)


def main(spec_path, src, dst, steps_dir=None):
    spec = json.load(open(spec_path, encoding="utf-8"))
    im = Image.open(src).convert("RGB")
    clean = im.copy()  # decoded views are cut from the untouched image
    s = im.width / 3840
    d = ImageDraw.Draw(im)
    line = max(3, round(7 * s))
    gap = round(14 * s)
    tf, nf = font("title", round(64 * s)), font("note", round(40 * s))
    frame = lambda x0, y0, x1, y1: d.rectangle((x0 - line, y0 - line, x1 + line - 1, y1 + line - 1), outline=YELLOW, width=line)

    name = spec.get("file_name_clue")
    if name:  # only when the file name itself is a clue
        hx, hy = (round(v * s) for v in name.get("at", [80, 50]))
        text_block(d, hx, hy, lines_of(spec["artwork"], name.get("notes", []), tf, nf, upper=False), n=name["n"])

    for m in spec["marks"]:
        x0, y0, x1, y1 = m["box"]
        decoded = enhance(clean.crop((x0, y0, x1, y1)), m.get("enhance", "stretch"),
                          m.get("channel", "L"), m.get("radius", 12), m.get("level", 100))
        # the decoded view goes right on top of the clue, where it really is
        im.paste(decoded, (x0, y0))
        frame(x0, y0, x1, y1)
        target = (x0 - line, y0 - line, x1 + line, y1 + line)

        zoom = m.get("zoom")
        if zoom:  # a bigger copy beside clues too small to read in place
            big = stack_rows(decoded, zoom.get("rows", 1), max(1, round(decoded.height * 0.08)))
            w = round(zoom["width"] * s)
            h = round(big.height * w / big.width)
            big = big.resize((w, h), Image.NEAREST if m.get("enhance") in ("threshold", "bumps") else Image.LANCZOS)
            zx, zy = (round(v * s) for v in zoom["at"])
            zrect = (zx - line, zy - line, zx + w + line, zy + h + line)
            connect(d, target, zrect, line)
            im.paste(big, (zx, zy))
            frame(zx, zy, zx + w, zy + h)
            target = zrect
            out = big
        else:
            out = decoded
        if steps_dir:
            step = out.resize((out.width * 2, out.height * 2), Image.LANCZOS) if out.width < 1200 else out
            step.save(f"{steps_dir}/{spec.get('steps', 'clue')}-{m['n']:02d}{m.get('part', '')}.png")

        lab = m.get("label", {})
        lines = lines_of(lab.get("text", m.get("title", "")), lab.get("notes", []), tf, nf)
        place_text(d, target, lab.get("side", "above"), lines, gap, n=m["n"])

    im.save(dst, quality=92)


if __name__ == "__main__":
    if len(sys.argv) not in (4, 5):
        sys.exit(__doc__)
    main(*sys.argv[1:])
