#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Passline 아이콘·공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트, Pillow 만 사용.

실행: python3 scripts/make_og.py
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
SERIF = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjo.ttf"]
MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (241, 239, 231)
CARD = (250, 248, 242)
INK = (23, 25, 23)
DEEP = (44, 70, 54)
DEEP2 = (72, 102, 79)
MUT = (74, 76, 71)
FAINT = (91, 93, 86)
RULE = (211, 207, 191)
SIGNAL = (147, 51, 31)
SIGNAL_SOFT = (244, 225, 217)

NAME = "Passline"
SUB = "여권 발급·수령 대장"
HEAD_1 = "사진은 신청 전 여섯 달,"
HEAD_2 = "여권은 교부 뒤 여섯 달 안에"
CHIPS = [("10", "표본 행"), ("8", "판정 신호"), ("27", "대장 항목"), ("0", "전송")]


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sans(size):
    return _font(SANS, size)


def serif(size):
    return _font(SERIF, size)


def mono(size):
    return _font(MONO, size)


SVG = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Passline">\n'
    '<rect width="64" height="64" rx="13" fill="#2c4636"/>\n'
    '<rect x="13" y="12" width="30" height="38" rx="3" fill="#dbe5db"/>\n'
    '<path d="M19 21h18M19 27h18M19 33h12" stroke="#2c4636" stroke-width="2" stroke-linecap="round"/>\n'
    '<path d="M19 42l3 3 5-6" fill="none" stroke="#2c4636" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>\n'
    '<circle cx="44" cy="42" r="9" fill="none" stroke="#93331f" stroke-width="3"/>\n'
    '<path d="M50.5 48.5L56 54" stroke="#93331f" stroke-width="3" stroke-linecap="round"/>\n'
    '</svg>\n'
)


def main() -> int:
    ASSETS.mkdir(parents=True, exist_ok=True)
    (ASSETS / "favicon.svg").write_text(SVG, encoding="utf-8")

    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for y in range(0, H, 4):
        d.line([(0, y), (W, y)], fill=(236, 233, 224))
    d.ellipse([-260, -260, 520, 300], fill=(234, 232, 222))
    d.ellipse([840, -180, 1480, 320], fill=(242, 231, 222))

    d.rounded_rectangle([72, 62, 130, 120], radius=13, fill=DEEP)
    d.text((83, 77), "PL", font=sans(24), fill=(219, 229, 219))
    d.text((148, 66), NAME, font=serif(38), fill=DEEP)
    d.text((148, 112), SUB, font=sans(19), fill=FAINT)
    d.text((W - 76, 74), "two six-month windows", font=mono(17), fill=FAINT, anchor="ra")

    d.text((74, 178), HEAD_1, font=serif(64), fill=INK)
    d.text((74, 262), HEAD_2, font=serif(54), fill=DEEP)

    body = "사진 6개월 · 수수료 별표 · 유효기간 10·5·1년 · 대리 세 사유 · 6개월 미수령"
    d.text((78, 356), body, font=sans(21), fill=DEEP2)

    d.rounded_rectangle([74, 440, W - 74, 548], radius=14, fill=CARD, outline=RULE, width=1)
    x = 100
    for num, label in CHIPS:
        d.text((x, 456), num, font=serif(38), fill=DEEP)
        d.text((x, 506), label, font=sans(17), fill=FAINT)
        x += 185

    d.rounded_rectangle([W - 330, 452, W - 100, 536], radius=12, fill=SIGNAL_SOFT, outline=(214, 178, 165), width=1)
    d.text((W - 300, 462), "표본 73.0 · C", font=sans(24), fill=SIGNAL)
    d.text((W - 300, 500), "지적 17건 · 전송 0", font=sans(18), fill=MUT)

    d.text((76, 578), "changgi.github.io/passline", font=mono(17), fill=FAINT)
    d.text((W - 76, 578), "MIT · KO/EN · 0 bytes sent", font=mono(17), fill=FAINT, anchor="ra")

    img.save(ROOT / "og.png", optimize=True)

    def icon(size: int, path: pathlib.Path):
        icon_img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        di = ImageDraw.Draw(icon_img)
        r = max(2, size // 5)
        di.rounded_rectangle([0, 0, size - 1, size - 1], radius=r, fill=DEEP + (255,))
        di.rounded_rectangle([size * 0.18, size * 0.16, size * 0.68, size * 0.84], radius=max(1, size // 24),
                             fill=(219, 229, 219, 255))
        for k in range(3):
            yy = size * (0.30 + 0.10 * k)
            di.line([(size * 0.27, yy), (size * 0.58, yy)], fill=DEEP + (255,), width=max(1, size // 40))
        di.line([(size * 0.27, size * 0.64), (size * 0.34, size * 0.70), (size * 0.45, size * 0.56)],
                fill=DEEP + (255,), width=max(2, size // 34))
        di.ellipse([size * 0.54, size * 0.54, size * 0.86, size * 0.86], outline=SIGNAL + (255,), width=max(2, size // 26))
        di.line([(size * 0.83, size * 0.83), (size * 0.94, size * 0.94)], fill=SIGNAL + (255,), width=max(2, size // 24))
        icon_img.save(path)

    icon(512, ASSETS / "icon-512.png")
    icon(192, ASSETS / "icon-192.png")
    icon(180, ASSETS / "apple-touch-icon.png")
    icon(32, ASSETS / "favicon-32.png")
    print("wrote og.png, favicon.svg, icons")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
