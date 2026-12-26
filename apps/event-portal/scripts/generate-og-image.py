#!/usr/bin/env python3
"""Generate public/og-image.png (1200×630) for Open Graph / Twitter / LinkedIn."""
from __future__ import annotations

from pathlib import Path

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError as exc:  # pragma: no cover
    raise SystemExit(
        "Pillow required: python3 -m pip install --user pillow"
    ) from exc

ROOT = Path(__file__).resolve().parents[1] / "public"
W, H = 1200, 630
BG = (0x1B, 0x22, 0x11)
FOREST = (0x2A, 0x32, 0x18)
TERRACOTTA = (0xA8, 0x57, 0x51)
CREAM = (0xF4, 0xF0, 0xE6)
INK = (0x13, 0x16, 0x1B)
TITLE = "NX Exhibition Portal"
TAGLINE = (
    "Search exhibitions in Taipei and Tokyo. "
    "Confirm on the official page or LINE."
)
EYEBROW = "Taipei · Tokyo exhibitions"


def _font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else None,
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" if bold else None,
        "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf" if bold else None,
        "/System/Library/Fonts/Supplemental/Georgia Bold.ttf" if bold else None,
        "/System/Library/Fonts/Supplemental/Georgia.ttf",
    ]
    for path in candidates:
        if path and Path(path).is_file():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def _wrap(
    draw: ImageDraw.ImageDraw, text: str, font: ImageFont.ImageFont, max_width: int
) -> list[str]:
    words = text.split()
    lines: list[str] = []
    current = ""
    for word in words:
        trial = f"{current} {word}".strip()
        if draw.textlength(trial, font=font) <= max_width:
            current = trial
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def main() -> None:
    img = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(img)
    for cx, cy, r, color in [
        (180, 90, 200, FOREST),
        (1080, 520, 240, TERRACOTTA),
        (640, 40, 140, (0x3A, 0x42, 0x24)),
    ]:
        for i in range(r, 0, -6):
            t = 1 - i / r
            c = tuple(
                min(255, int(BG[j] + 40 * t * (color[j] - BG[j]) / 255))
                for j in range(3)
            )
            draw.ellipse([cx - i, cy - i, cx + i, cy + i], fill=c)

    # Favicon-like tile: dark board + terracotta asterisk
    draw.rounded_rectangle([48, 48, 156, 156], radius=16, fill=TERRACOTTA)
    draw.rounded_rectangle([60, 60, 144, 144], radius=12, fill=BG)
    draw.line([(102, 78), (102, 126)], fill=TERRACOTTA, width=8)
    draw.line([(78, 102), (126, 102)], fill=TERRACOTTA, width=8)

    font_eyebrow = _font(22, bold=True)
    font_title = _font(56, bold=True)
    font_sub = _font(28, bold=False)

    draw.text((120, 210), EYEBROW.upper(), font=font_eyebrow, fill=TERRACOTTA)
    draw.text((120, 248), TITLE, font=font_title, fill=CREAM)

    lines = _wrap(draw, TAGLINE, font_sub, 960)
    y = 340
    for line in lines[:3]:
        draw.text((120, y), line, font=font_sub, fill=CREAM)
        y += 40

    draw.rectangle([0, H - 10, W, H], fill=TERRACOTTA)
    ROOT.mkdir(parents=True, exist_ok=True)
    out = ROOT / "og-image.png"
    img.save(out, "PNG", optimize=True)
    print("wrote", out, img.size)


if __name__ == "__main__":
    main()
