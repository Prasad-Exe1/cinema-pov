"""Sample colours from the cropped reference phones at CSS-px coordinates.

Coordinates are in the 390-px-wide phone space measured from
design/reference/phone{n}@390.png. Each sample averages a small patch of the
full-resolution crop. Writes design/reference/colors.json.
"""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
phones = {n: Image.open(ROOT / f"design/reference/phone{n}.png").convert("RGB") for n in (1, 2, 3)}


def sample(n, x, y, r=2):
    im = phones[n]
    s = im.width / 390
    cx, cy = round(x * s), round(y * s)
    px = [im.getpixel((cx + dx, cy + dy)) for dx in range(-r, r + 1) for dy in range(-r, r + 1)]
    return "#%02x%02x%02x" % tuple(round(sum(p[i] for p in px) / len(px)) for i in range(3))


def brightest(n, box):
    """Brightest pixel in a CSS-px box (text colour)."""
    im = phones[n]
    s = im.width / 390
    crop = im.crop(tuple(round(v * s) for v in box))
    best = max(crop.getdata(), key=lambda p: sum(p))
    return "#%02x%02x%02x" % best


samples = {
    "page.top": sample(1, 195, 150),
    "page.mid": sample(1, 195, 380),
    "page.bottom": sample(1, 10, 840),
    "card.fill": sample(1, 330, 570),
    "card.fillTop": sample(1, 330, 492),
    "card.edge": sample(1, 23, 540, 1),
    "search.fill": sample(1, 330, 421),
    "search.edgeTop": sample(1, 196, 398, 1),
    "search.placeholder": brightest(1, (70, 412, 350, 430)),
    "pill.fill": sample(1, 196, 557),
    "pill.text": brightest(1, (70, 550, 190, 565)),
    "pill.icon": sample(1, 55, 557, 1),
    "headline": brightest(1, (50, 210, 350, 240)),
    "subtitle": brightest(1, (30, 315, 360, 333)),
    "wordmark": brightest(1, (120, 100, 270, 122)),
    "cta.top": sample(1, 196, 758, 1),
    "cta.upper": sample(1, 300, 768),
    "cta.centre": sample(1, 300, 785),
    "cta.lower": sample(1, 300, 803),
    "cta.bottom": sample(1, 300, 812, 1),
    "cta.end": sample(1, 30, 785),
    "cta.text": brightest(1, (100, 775, 300, 795)),
    "map.bg": sample(2, 195, 620),
    "arc.centre": sample(2, 195, 172, 1),
    "arc.end": sample(2, 40, 193, 1),
    "arc.glow": sample(2, 195, 230),
    "screenLabel": brightest(2, (165, 192, 225, 206)),
    "hairline": sample(2, 120, 273, 0),
    "rowLetter": brightest(2, (24, 283, 36, 299)),
    "dot.brown": sample(2, 58, 291, 1),
    "dot.orangeBrown": sample(2, 79, 291, 1),
    "dot.slate": sample(2, 100, 291, 1),
    "dot.olive": sample(2, 121, 291, 1),
    "dot.oliveLight": sample(2, 143, 291, 1),
    "dot.teal": sample(2, 164, 291, 1),
    "dot.slate2": sample(2, 185, 291, 1),
    "dot.warm": sample(2, 249, 291, 1),
    "dot.lavender": sample(2, 100, 423, 1),
    "dot.mauve": sample(2, 206, 449, 1),
    "badge.fill": sample(2, 266, 520, 1),
    "badge.fillLow": sample(2, 266, 538, 1),
    "badge.glow": sample(2, 296, 528, 1),
    "sightline": brightest(2, (238, 395, 248, 405)),
    "sheet.fill": sample(2, 60, 700),
    "sheet.fillLow": sample(2, 60, 830),
    "sheet.edgeTop": sample(2, 195, 643, 0),
    "sheet.title": brightest(2, (120, 668, 270, 688)),
    "sheet.muted": brightest(2, (110, 698, 280, 712)),
    "sheet.hint": brightest(2, (125, 806, 265, 820)),
    "pov.stripFill": sample(3, 60, 668),
    "pov.stripFillLow": sample(3, 190, 728),
    "pov.label": brightest(3, (40, 678, 105, 692)),
    "pov.value": brightest(3, (45, 700, 100, 720)),
    "pov.buttonFill": sample(3, 30, 802),
    "pov.footer": brightest(3, (110, 823, 280, 837)),
    "pov.screenCentre": sample(3, 120, 340, 3),
    "pov.screenEdge": sample(3, 50, 400, 2),
    "pov.ceiling": sample(3, 60, 250, 3),
    "pov.lowerRoom": sample(3, 30, 640, 3),
}
(ROOT / "design/reference/colors.json").write_text(json.dumps(samples, indent=2) + "\n")
for key, value in samples.items():
    print(f"{key:22s} {value}")
