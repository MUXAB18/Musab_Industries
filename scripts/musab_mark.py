"""The mark put on instrument pictures: the Musab M and name side by side, as dark etched ink."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent

def mark(height):
    """An RGBA lockup `height` pixels tall."""
    logo = Image.open(ROOT / "public/logo-musab-light.png").getchannel("A")
    def part(y0, y1, h):
        piece = logo.crop((0, y0, logo.width, y1))
        piece = piece.crop(piece.getbbox())
        return piece.resize((round(piece.width * h / piece.height), h), Image.LANCZOS)
    m, word = part(0, 600, height), part(640, 930, round(height * 14 / 23))
    gap = round(height * 6 / 23)
    lock = Image.new("L", (m.width + gap + word.width, m.height))
    lock.paste(m, (0, 0))
    lock.paste(word, (m.width + gap, (m.height - word.height) // 2))
    ink = Image.new("RGBA", lock.size, (16, 21, 26, 255))
    ink.putalpha(lock.point(lambda p: int(p * 0.92)))
    return ink
