"""Crop the three phone screens out of design/reference/Reference.png.

Finds each phone's dark screen area by scanning for near-black pixels inside
three horizontal bands, then writes design/reference/phone{1,2,3}.png plus
design/reference/phones.json with the screen boxes.
"""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ref = Image.open(ROOT / "design/reference/Reference.png").convert("RGB")
mask = ref.convert("L").point(lambda v: 255 if v < 60 else 0)
width, height = mask.size


def column_fill(x0, x1):
    """Fraction of dark pixels per column (box-resize to one row)."""
    strip = mask.crop((x0, 0, x1, height)).resize((x1 - x0, 1), Image.BOX)
    return [v / 255 for v in strip.getdata()]


def row_fill(x0, x1):
    strip = mask.crop((x0, 0, x1, height)).resize((1, height), Image.BOX)
    return [v / 255 for v in strip.getdata()]


bands = [(0, width // 3), (width // 3, 2 * width // 3), (2 * width // 3, width)]
boxes = []
for index, (x0, x1) in enumerate(bands, start=1):
    cols = [i for i, v in enumerate(column_fill(x0, x1)) if v > 0.55]
    left, right = x0 + min(cols), x0 + max(cols)
    rows = [i for i, v in enumerate(row_fill(left, right)) if v > 0.5]
    top, bottom = min(rows), max(rows)
    # Inset past the bezel's rounded inner edge.
    inset = 10
    box = (left + inset, top + inset, right - inset, bottom - inset)
    boxes.append({"phone": index, "box": box, "size": [box[2] - box[0], box[3] - box[1]]})
    ref.crop(box).save(ROOT / f"design/reference/phone{index}.png")
# The middle band also catches the light backdrop; centre phone 2 between 1 and 3.
b1, b3 = boxes[0]["box"], boxes[2]["box"]
mid = (b1[0] + b3[0]) // 2
box = (mid, b1[1], mid + (b1[2] - b1[0]), b1[3])
boxes[1] = {"phone": 2, "box": box, "size": [box[2] - box[0], box[3] - box[1]]}
ref.crop(box).save(ROOT / "design/reference/phone2.png")

# 390-px-wide versions so layout can be read in CSS px directly.
for item in boxes:
    phone = Image.open(ROOT / f"design/reference/phone{item['phone']}.png")
    scale = 390 / phone.width
    item["cssScale"] = round(scale, 4)
    phone.resize((390, round(phone.height * scale)), Image.LANCZOS).save(
        ROOT / f"design/reference/phone{item['phone']}@390.png"
    )
(ROOT / "design/reference/phones.json").write_text(json.dumps(boxes, indent=2) + "\n")
print(json.dumps(boxes))
