#!/usr/bin/env python3
"""Sample design colours from "CinemaPOV Ref.jpg".

Run from the repository root:  python3 scripts/sample-reference-colors.py
Coordinates are in the original 1536x2752 bitmap. Each sample is the median of
a small window so JPEG noise does not skew the result. For small, saturated
features (badge, pill text) the most chromatic pixels in a box are used.
"""
from __future__ import annotations

import json
from statistics import median

from PIL import Image

IMAGE = "CinemaPOV Ref.jpg"


def hexify(rgb):
    return "#" + "".join(f"{round(c):02x}" for c in rgb)


def window_median(im, x, y, r=3):
    px = [im.getpixel((x + dx, y + dy)) for dx in range(-r, r + 1) for dy in range(-r, r + 1)]
    return tuple(median(p[i] for p in px) for i in range(3))


def chroma(p):
    return max(p) - min(p)


def most_chromatic(im, box, top=40):
    x0, y0, x1, y1 = box
    px = [im.getpixel((x, y)) for x in range(x0, x1) for y in range(y0, y1)]
    px.sort(key=lambda p: (chroma(p), sum(p)), reverse=True)
    best = px[:top]
    return tuple(median(p[i] for p in best) for i in range(3))


def main():
    im = Image.open(IMAGE).convert("RGB")
    samples = {
        # Selected-seat badge (K12) fill, sampled beside the label text.
        "seatSelected": window_median(im, 838, 1478, 2),
        # Available seat: neutral slate dots (row A, centre-left block).
        "seatAvailable": window_median(im, 732, 1230, 3),
        "seatAvailableCool": window_median(im, 918, 1230, 3),
        # Recliner: warm-brown dots (row A, right block).
        "seatRecliner": window_median(im, 825, 1230, 3),
        # Lavender dot, row G - treated as accessible.
        "seatAccessible": window_median(im, 663, 1372, 3),
        # "Estimated Geometry" pill on the first theatre card.
        "pillBackground": window_median(im, 287, 1530, 2),
        "pillText": most_chromatic(im, (150, 1522, 281, 1537)),
        # Sightline stroke near the badge.
        "sightline": most_chromatic(im, (836, 1430, 852, 1460), top=12),
        # Experience POV CTA, vertical gradient left of the label.
        "ctaHighlight": window_median(im, 640, 1712, 1),
        "ctaTop": window_median(im, 640, 1724, 2),
        "ctaMid": window_median(im, 640, 1750, 2),
        "ctaRim": window_median(im, 640, 1776, 1),
    }
    out = {name: hexify(rgb) for name, rgb in samples.items()}
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main()
