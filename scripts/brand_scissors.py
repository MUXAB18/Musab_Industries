"""Prepares the owner's scissors picture: cleans the cut-out edge, replaces the other brand name
on the shank with the Musab logo, and writes public/surgical/scissors.webp.
Usage: python3 scripts/brand_scissors.py <picture with transparent background>   (needs Pillow and numpy)
The numbers below were measured on the 1536 x 1024 picture supplied on 2026-11-27."""
import sys
import numpy as np
from PIL import Image, ImageFilter
from musab_mark import ROOT, mark

ANGLE, CENTRE, K = 24.8, (907, 447), 4  # slope of the shank, middle of the old name, working scale

src = Image.open(sys.argv[1]).convert("RGBA")
assert src.size == (1536, 1024), "measured for a 1536 x 1024 picture"

# 1. cut-out edge: drop faint specks and the pale fringe
alpha = np.asarray(src.getchannel("A"), float)
alpha = np.clip((alpha - 0.30 * 255) / 0.66, 0, 255)
solid = Image.fromarray(((alpha > 128) * 255).astype("uint8")).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(9))
src.putalpha(Image.fromarray((np.minimum(alpha, np.asarray(solid, float))).astype("uint8")))

# 2. with the shank turned level, rebuild its flat face from the clean steel on both sides of the name
level = np.asarray(src.rotate(-ANGLE, resample=Image.BICUBIC, center=CENTRE).convert("RGB"), float)
top = lambda x: 426 + (x - 820) * 8.5 / 200
bottom = lambda x: 460.3 - (x - 820) * 2.3 / 200
LEFT, RIGHT = 830, 983

def column(x, v):
    cols = []
    for cx in range(x - 2, x + 2):
        y = top(cx) + v * (bottom(cx) - top(cx))
        y0 = int(y); f = y - y0
        cols.append(level[y0, cx] * (1 - f) + level[y0 + 1, cx] * f)
    return np.mean(cols, axis=0)

patch = np.zeros((int(70), RIGHT - LEFT + 1, 4))
ORIGIN_Y = 410
for i, x in enumerate(range(LEFT, RIGHT + 1)):
    t, b, s = top(x), bottom(x), (x - LEFT) / (RIGHT - LEFT)
    for y in range(int(t), int(b) + 2):
        v = min(1, max(0, (y - t) / (b - t)))
        colour = column(LEFT, v) * (1 - s) + column(RIGHT, v) * s
        cover = min(1, max(0, y - t - 0.3), max(0, b - y + 0.2)) * min(1, (x - LEFT + 1) / 3, (RIGHT - x + 1) / 3)
        patch[y - ORIGIN_Y, i] = [*colour, 255 * cover]

layer = Image.new("RGBA", (src.width * K, src.height * K))
face = Image.fromarray(patch.astype("uint8"), "RGBA")
layer.alpha_composite(face.resize((face.width * K, face.height * K), Image.BILINEAR), (LEFT * K, ORIGIN_Y * K))

# 3. the mark
lock = ink = mark(23 * K)
mid_x = 906; mid_y = (top(mid_x) + bottom(mid_x)) / 2
layer.alpha_composite(ink, (mid_x * K - lock.width // 2, round(mid_y * K) - lock.height // 2))

# 4. turn the new work back onto the slope and join it to the picture
layer = layer.rotate(ANGLE, resample=Image.BICUBIC, center=(CENTRE[0] * K, CENTRE[1] * K)).resize(src.size, Image.LANCZOS)
keep = src.getchannel("A")
src.alpha_composite(layer)
src.putalpha(keep)
out = src.crop(keep.point(lambda p: 255 if p > 12 else 0).getbbox())
out.save(ROOT / "public/surgical/scissors.webp", quality=92, alpha_quality=100, method=6)
print("public/surgical/scissors.webp", out.size)
