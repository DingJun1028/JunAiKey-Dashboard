#!/usr/bin/env python3
"""生成品牌素材：favicon（SVG/PNG）、apple-touch-icon、OG 分享卡。"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "brand")
os.makedirs(OUT, exist_ok=True)

TEAL = (21, 86, 94)
TEAL2 = (46, 127, 134)
GOLD = (176, 138, 69)
GOLD_SOFT = (217, 189, 131)
INK = (20, 32, 31)
INK_SOFT = (75, 90, 86)
PAPER = (244, 239, 227)
PAPER3 = (227, 218, 199)

SERIF = "/usr/share/fonts/noto/NotoSerifCJK-Regular.ttc"
SERIF_B = "/usr/share/fonts/noto/NotoSerifCJK-Bold.ttc"
SANS = "/usr/share/fonts/noto/NotoSansCJK-Regular.ttc"
DSERIF = "/usr/share/fonts/dejavu/DejaVuSerif.ttf"
DSANS = "/usr/share/fonts/dejavu/DejaVuSans.ttf"
TC = 3


def cf(path, size, index=TC):
    """ttc 取繁體字面（index 3）；ttf 不帶 index（傳 index 會報 invalid pixel size）。"""
    if path.endswith(".ttc"):
        return ImageFont.truetype(path, size, index=index)
    return ImageFont.truetype(path, size)


def tracked(draw, xy, text, font, fill, track=0.0, anchor="la"):
    """逐字排版，track 為字距（px）。"""
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill, anchor=anchor)
        x += font.getlength(ch) + track
    return x - track + (font.getlength(text) if not text else 0) * 0


def tracked_width(text, font, track=0.0):
    return sum(font.getlength(c) for c in text) + track * max(0, len(text) - 1)


# ---------- favicon 幾何 ----------
def draw_key(draw, size, color, w):
    """在 size x size 畫布上畫鑰匙（頭在上、齒朝右）。"""
    s = size / 64.0
    cx, cy, r = 32 * s, 23 * s, 8.5 * s
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=color, width=w)
    draw.line([(cx, cy + r), (cx, 50 * s)], fill=color, width=w)
    draw.line([(cx, 43 * s), (cx + 8 * s, 43 * s)], fill=color, width=w)
    draw.line([(cx, 50 * s), (cx + 6 * s, 50 * s)], fill=color, width=w)


def make_icon(size, radius_frac=0.22, frame=True):
    """4x 超取樣後縮放，邊緣乾淨。"""
    ss = 4
    S = size * ss
    im = Image.new("RGB", (S, S), TEAL)
    d = ImageDraw.Draw(im)
    pad = int(S * 0.08)
    if frame:
        d.rounded_rectangle([pad, pad, S - pad, S - pad], radius=int(S * radius_frac * 0.8),
                            outline=GOLD_SOFT, width=max(1, int(S * 0.012)))
    draw_key(d, S, GOLD_SOFT, max(2, int(S * 0.045)))
    im = im.resize((size, size), Image.LANCZOS)
    # 圓角遮罩（透明角）
    mask = Image.new("L", (size * ss, size * ss), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size * ss - 1, size * ss - 1],
                                           radius=int(size * ss * radius_frac), fill=255)
    mask = mask.resize((size, size), Image.LANCZOS)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out


SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="萬能代理">
  <rect width="64" height="64" rx="14" fill="#15565e"/>
  <rect x="5.5" y="5.5" width="53" height="53" rx="10" fill="none" stroke="#d9bd83" stroke-width="1.2" opacity=".85"/>
  <g fill="none" stroke="#d9bd83" stroke-width="3" stroke-linecap="round">
    <circle cx="32" cy="23" r="8"/>
    <path d="M32 31v19M32 43h8M32 50h6"/>
  </g>
</svg>
"""

# ---------- OG 分享卡 ----------
def radial(im, cx, cy, r, color, max_alpha):
    """以 64px 小遮罩放大做一次柔暈，alpha 上限固定，不疊加。"""
    m = Image.new("L", (64, 64), 0)
    px = m.load()
    for y in range(64):
        for x in range(64):
            dx, dy = (x - 31.5) / 31.5, (y - 31.5) / 31.5
            t = min(1.0, (dx * dx + dy * dy) ** 0.5)
            px[x, y] = int(max_alpha * (1 - t) ** 2)
    mask = m.resize((r * 2, r * 2), Image.BICUBIC)
    layer = Image.new("RGBA", im.size, (0, 0, 0, 0))
    layer.paste(Image.new("RGBA", mask.size, tuple(color) + (255,)), (cx - r, cy - r), mask)
    return Image.alpha_composite(im.convert("RGBA"), layer).convert("RGB")


def make_og():
    W, H = 1200, 630
    im = Image.new("RGB", (W, H), PAPER)
    im = radial(im, W - 30, -40, 560, (173, 135, 72), 14)
    im = radial(im, -70, H - 30, 480, (21, 86, 94), 9)
    d = ImageDraw.Draw(im, "RGBA")

    # 版框
    d.rectangle([28, 28, W - 29, H - 29], outline=INK + (34,), width=1)

    # 肖像：400 方形 + 髮線框 + 圖說
    ph = Image.open(os.path.join(ROOT, "assets", "portraits", "silver-00-short.png")).convert("RGB")
    ph = ph.resize((400, 400), Image.LANCZOS)
    im.paste(ph, (80, 104))
    d.rectangle([68, 92, 491, 515], outline=GOLD_SOFT + (220,), width=1)
    d.rectangle([80, 104, 479, 503], outline=INK + (46,), width=1)
    tracked(d, (80, 534), "SILVER FORM · 白銀相", cf(SERIF, 16), GOLD, 2.2)

    # 右欄
    x0 = 552
    tracked(d, (x0, 112), "ESG SUNSHINE · CHARACTER COMPENDIUM", cf(DSANS, 15, 0), TEAL, 3.0)
    d.rectangle([x0, 142, x0 + 64, 143], fill=GOLD + (255,))
    tracked(d, (x0 - 2, 182), "萬能代理", cf(SERIF, 80), INK, 1.5)
    tracked(d, (x0, 302), "UNIVERSAL PROXY", cf(SERIF, 25, 0), GOLD, 6.0)
    d.rectangle([x0, 356, 1120, 356], fill=INK + (26,), width=1)

    body = [
        "卡面是憑證；赫耳墨斯是它的身體。",
        "白銀／琥珀兩相 · 十四式動作",
        "八表情、動態規格，附生成提示詞。",
    ]
    for i, line in enumerate(body):
        d.text((x0, 382 + i * 42), line, font=cf(SERIF, 25), fill=INK_SOFT + (255,))

    tracked(d, (x0, 556), "14 ACTIONS · 8 FACES · 2 FORMS", cf(DSANS, 14, 0), INK + (150,), 2.4)
    vw = tracked_width("v1.0 · 2026", cf(DSANS, 14, 0), 2.4)
    tracked(d, (1120 - vw, 556), "v1.0 · 2026", cf(DSANS, 14, 0), INK + (120,), 2.4)

    out = os.path.join(OUT, "og-card.jpg")
    im.save(out, quality=92, subsampling=0, optimize=True, progressive=False)
    return out

def main():
    with open(os.path.join(OUT, "favicon.svg"), "w", encoding="utf-8") as f:
        f.write(SVG)
    make_icon(32).save(os.path.join(OUT, "favicon-32.png"))
    make_icon(192).save(os.path.join(OUT, "icon-192.png"))
    make_icon(512).save(os.path.join(OUT, "icon-512.png"))
    # apple-touch 需不透明，縮放後補紙色底
    at = make_icon(180)
    bg = Image.new("RGB", (180, 180), TEAL)
    bg.paste(at, (0, 0), at)
    bg.save(os.path.join(OUT, "apple-touch-icon-180.png"))
    make_og()
    for f in sorted(os.listdir(OUT)):
        if not f.lower().endswith((".png", ".jpg")):
            continue
        p = os.path.join(OUT, f)
        im = Image.open(p)
        print(f"{f:28} {im.size[0]}x{im.size[1]} {os.path.getsize(p)/1024:.1f}KB")


if __name__ == "__main__":
    main()