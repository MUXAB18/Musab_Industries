"""Cuts the owner's instrument pictures off their white background, marks each with the Musab logo and
writes public/surgical/<name>.webp.
Usage: python3 scripts/brand_instruments.py <forceps picture> <tweezers picture> <holder picture>   (needs Pillow)
The numbers below were measured on the 1536 x 1024 pictures supplied on 2026-11-27."""
import sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from musab_mark import ROOT, mark

K = 4
# name: places inside closed loops, then the logo's middle, slope in degrees and height
PICTURES = {
    "forceps": ([(202, 510), (448, 828), (713, 448)], (1100, 252), 30, 27),
    "tweezers": ([], (1264, 244), 22.5, 31),
    "holder": ([(1212, 126), (1373, 603), (800, 540)], (292, 733), 22.5, 25),
}

assert len(sys.argv) == 4, __doc__
for (name, (holes, centre, angle, height)), source in zip(PICTURES.items(), sys.argv[1:]):
    rgb = Image.open(source).convert("RGB")
    assert rgb.size == (1536, 1024), "measured for 1536 x 1024 pictures"
    # 1. background: near-white pixels reachable from the border or from inside a loop
    r, g, b = rgb.split()
    white = ImageChops.darker(ImageChops.darker(r, g), b).point(lambda p: 255 if p >= 246 else 0)
    framed = Image.new("L", (1538, 1026), 255)
    framed.paste(white, (1, 1))
    ImageDraw.floodfill(framed, (0, 0), 128)
    for x, y in holes:
        if framed.getpixel((x + 1, y + 1)) == 255:
            ImageDraw.floodfill(framed, (x + 1, y + 1), 128)
    alpha = framed.crop((1, 1, 1537, 1025)).point(lambda p: 0 if p == 128 else 255)
    # trim the pale rim, then soften it by a hair
    # (gold fades into white more gently than steel, so it loses one pixel more)
    alpha = alpha.filter(ImageFilter.MinFilter(5 if name == "holder" else 3)).filter(ImageFilter.GaussianBlur(0.7))
    # 2. the mark, drawn large and turned to follow the steel
    ink = mark(height * K)
    layer = Image.new("RGBA", (ink.width + 40, ink.width + 40))
    layer.alpha_composite(ink, (20, (layer.height - ink.height) // 2))
    layer = layer.rotate(angle, resample=Image.BICUBIC)
    layer = layer.resize((layer.width // K, layer.height // K), Image.LANCZOS)
    out = rgb.convert("RGBA")
    out.alpha_composite(layer, (centre[0] - layer.width // 2, centre[1] - layer.height // 2))
    out.putalpha(alpha)
    out = out.crop(alpha.point(lambda p: 255 if p > 12 else 0).getbbox())
    out.save(ROOT / f"public/surgical/{name}.webp", quality=92, alpha_quality=100, method=6)
    print(name, out.size)
