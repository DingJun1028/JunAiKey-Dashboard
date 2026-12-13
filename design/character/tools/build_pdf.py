#!/usr/bin/env python3
"""A4 print edition, ReportLab only (WeasyPrint removed: OOM-crashed iSH)."""
import json, re, sys, subprocess
from pathlib import Path
from PIL import Image as PILImage
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_JUSTIFY, TA_LEFT
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table,
                                TableStyle, Image, KeepTogether)
from pypdf import PdfWriter, PdfReader
from reportlab.pdfgen import canvas as rl_canvas

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "build"
PARTS = OUT / "parts"
IMG = OUT / "img"
for d in (OUT, PARTS, IMG, OUT / "fonts"):
    d.mkdir(parents=True, exist_ok=True)

FONT = OUT / "fonts" / "wqy-sub.ttf"
FULL_FONT = Path("/usr/share/fonts/wqy-zenhei/wqy-zenhei.ttc")
BULLET_FONT = Path("/usr/share/fonts/dejavu/DejaVuSans.ttf")


def _book_chars():
    chars = {chr(i) for i in range(32, 127)}
    for p in sorted(ROOT.rglob("*")):
        if not p.is_file() or p.suffix not in {".md", ".html", ".py", ".json", ".js", ".css"}:
            continue
        if "build" in p.parts or "node_modules" in p.parts:
            continue
        chars.update(p.read_text(encoding="utf-8", errors="ignore"))
    chars.discard("\u2022")
    return chars


def ensure_font():
    chars = _book_chars()
    FONT.parent.mkdir(parents=True, exist_ok=True)
    txt = FONT.parent / "chars.txt"
    txt.write_text("".join(sorted(chars)), encoding="utf-8")
    cmd = ["pyftsubset", str(FULL_FONT), "--font-number=0",
           "--text-file=" + str(txt), "--output-file=" + str(FONT),
           "--layout-features=*", "--glyph-names", "--symbol-cmap",
           "--legacy-cmap", "--notdef-glyph", "--notdef-outline",
           "--recommended-glyphs"]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit("font subset failed: " + r.stderr[-400:])
    print("font", len(chars), "chars", FONT.stat().st_size, "bytes", flush=True)


ensure_font()
pdfmetrics.registerFont(TTFont("WQY", str(FONT)))
pdfmetrics.registerFont(TTFont("BULLET", str(BULLET_FONT)))
pdfmetrics.registerFontFamily("WQY", normal="WQY", bold="WQY",
                              italic="WQY", boldItalic="WQY")

PAPER = colors.HexColor("#f7f2e9")
INK = colors.HexColor("#1d2a30")
DEEP = colors.HexColor("#14333b")
TEAL = colors.HexColor("#1f4e5a")
MIST = colors.HexColor("#8a9aa5")
RULE = colors.HexColor("#cfc6b6")
W = A4[0] - 32 * mm

TOC = []

S = dict(
    body=ParagraphStyle("b", fontName="WQY", fontSize=9.6, leading=15.8,
                        alignment=TA_JUSTIFY, wordWrap="CJK", textColor=INK, spaceAfter=4.6),
    li=ParagraphStyle("l", fontName="WQY", fontSize=9.6, leading=15.2,
                      alignment=TA_JUSTIFY, wordWrap="CJK", textColor=INK,
                      leftIndent=12, bulletIndent=2, spaceAfter=2,
                      bulletFontName="BULLET", bulletFontSize=9.6),
    h2=ParagraphStyle("h2", fontName="WQY", fontSize=14, leading=19,
                      textColor=DEEP, spaceBefore=12, spaceAfter=3, keepWithNext=1, wordWrap="CJK"),
    h3=ParagraphStyle("h3", fontName="WQY", fontSize=10.6, leading=15,
                      textColor=TEAL, spaceBefore=7, spaceAfter=1.5, keepWithNext=1, wordWrap="CJK"),
    pre=ParagraphStyle("p", fontName="WQY", fontSize=7.9, leading=11.6,
                       textColor=colors.HexColor("#23424c"), wordWrap="CJK"),
    cell=ParagraphStyle("c", fontName="WQY", fontSize=7.9, leading=11.2, wordWrap="CJK", textColor=INK),
    cellh=ParagraphStyle("ch", fontName="WQY", fontSize=8.1, leading=11.2, wordWrap="CJK", textColor=colors.white),
    cap=ParagraphStyle("cap", fontName="WQY", fontSize=7.2, leading=10, textColor=MIST, wordWrap="CJK"),
    cn=ParagraphStyle("cn", fontName="WQY", fontSize=9.4, leading=13, textColor=DEEP, wordWrap="CJK", spaceBefore=2),
    ce=ParagraphStyle("ce", fontName="WQY", fontSize=7, leading=9.4, textColor=MIST, wordWrap="CJK"),
    cp=ParagraphStyle("cp", fontName="WQY", fontSize=7.6, leading=10.8, textColor=colors.HexColor("#33474f"),
                      wordWrap="CJK", spaceBefore=1.4),
)


def esc(s):
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def inline(s):
    s = esc(s)
    s = re.sub(r"`([^`]+)`", r'<font color="#1f4e5a">\1</font>', s)
    s = re.sub(r"\*\*([^*]+)\*\*", r'<font color="#14333b">\1</font>', s)
    s = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", s)
    s = re.sub(r"&lt;(https?://[^&]+?)&gt;", r"\1", s)
    return s


def md_blocks(text):
    lines = text.splitlines()
    blocks, para, i = [], [], 0
    def flush():
        if para:
            blocks.append(("p", inline(" ".join(para))))
            para.clear()
    while i < len(lines):
        ln = lines[i].rstrip()
        if ln.startswith("```"):
            flush(); i += 1; buf = []
            while i < len(lines) and not lines[i].startswith("```"):
                buf.append(lines[i]); i += 1
            blocks.append(("pre", "\n".join(buf))); i += 1; continue
        if ln.startswith("#"):
            flush(); i += 1
            m = re.match(r"^(#{1,6})\s+(.*)", ln)
            if m and len(m.group(1)) > 1:
                blocks.append(("h%d" % len(m.group(1)), inline(m.group(2))))
            continue
        if ln.startswith("|") and i + 1 < len(lines) and re.match(r"^\|[\s:|-]+\|$", lines[i + 1].strip()):
            flush(); rows = []
            def cells(r): return [c.strip() for c in r.strip().strip("|").split("|")]
            rows.append(cells(ln)); i += 2
            while i < len(lines) and lines[i].startswith("|"):
                rows.append(cells(lines[i])); i += 1
            blocks.append(("table", rows)); continue
        if re.match(r"^[-*]\s+", ln):
            flush(); blocks.append(("li", inline(re.sub(r"^[-*]\s+", "", ln)))); i += 1; continue
        if re.match(r"^\d+\.\s+", ln):
            flush(); blocks.append(("li", inline(re.sub(r"^\d+\.\s+", "", ln)))); i += 1; continue
        if ln.startswith(">"):
            flush(); blocks.append(("quote", inline(ln.lstrip("> ")))); i += 1; continue
        if ln.strip() in ("---", "***"):
            flush(); blocks.append(("hr", "")); i += 1; continue
        if not ln.strip():
            flush(); i += 1; continue
        para.append(ln.strip()); i += 1
    flush()
    return blocks


def crop(rel, width_px=560, ratio=4 / 3, box=(0.0, 0.0, 0.0, 0.0)):
    src = ROOT / rel
    dst = IMG / (Path(rel).stem + "-%d.jpg" % width_px)
    if dst.exists() and dst.stat().st_mtime > src.stat().st_mtime:
        return str(dst)
    im = PILImage.open(src).convert("RGB")
    w, h = im.size
    l, t, r, b = box
    x0, x1 = int(w * l), int(w * (1 - r))
    y0, y1 = int(h * t), int(h * (1 - b))
    bw, bh = x1 - x0, y1 - y0
    sw = min(bw, int(bh * ratio)); sh = int(sw / ratio)
    left = x0 + max(0, (bw - sw) // 2)
    top = y0 if ratio <= 1 else y0 + max(0, (bh - sh) // 2)
    im.crop((left, top, left + sw, top + sh)).resize((width_px, int(width_px / ratio)),
                                                     PILImage.LANCZOS).save(dst, "JPEG", quality=86)
    return str(dst)


FORBID_HEAD = "、。，．；：！？）］｝」』】》〉…—·％"
FORBID_TAIL = "（［｛「『【《〈"


def kinsoku(text, size, maxw):
    lines, cur, curv = [], [], 0.0
    for ch in text:
        w = pdfmetrics.stringWidth(ch, "WQY", size)
        if cur and curv + w > maxw:
            lines.append(cur); cur, curv = [ch], w
        else:
            cur.append(ch); curv += w
    if cur:
        lines.append(cur)
    for i in range(1, len(lines)):
        if lines[i][0] in FORBID_HEAD:
            lines[i - 1].append(lines[i].pop(0))
            if not lines[i]:
                lines.pop(i); i -= 1
    for i in range(len(lines) - 1):
        if lines[i][-1] in FORBID_TAIL:
            lines[i + 1].insert(0, lines[i].pop())
    return "<br/>".join(esc("".join(x)) for x in lines if x)


def header_footer(c, doc):
    c.saveState()
    c.setFont("WQY", 7.2); c.setFillColor(MIST)
    c.drawString(16 * mm, A4[1] - 11 * mm, "萬能代理 · 角色與動作集")
    c.drawRightString(A4[0] - 16 * mm, A4[1] - 11 * mm, "JunAiKey · Character & Action Set")
    c.restoreState()


def flow_blocks(blocks, with_rules=True):
    fl = []
    for kind, txt in blocks:
        if kind == "h2":
            fl += [Spacer(1, 5), Paragraph(txt, S["h2"])]
            if with_rules:
                fl.append(Table([[""]], colWidths=[W], rowHeights=[1.1],
                                style=TableStyle([("LINEBELOW", (0, 0), (-1, -1), 1.1, RULE),
                                                  ("TOPPADDING", (0, 0), (-1, -1), 0),
                                                  ("BOTTOMPADDING", (0, 0), (-1, -1), 0)])))
            fl.append(Spacer(1, 3))
        elif kind == "h3":
            fl.append(Paragraph(txt, S["h3"]))
        elif kind == "p":
            fl.append(Paragraph(txt, S["body"]))
        elif kind == "li":
            fl.append(Paragraph(txt, S["li"], bulletText="•"))
        elif kind == "quote":
            fl.append(Paragraph(txt, S["cap"]))
        elif kind == "pre":
            t = esc(txt).replace("\n", "<br/>")
            tab = Table([[Paragraph(t, S["pre"])]], colWidths=[W],
                        style=TableStyle([
                            ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#f0ebe0")),
                            ("BOX", (0, 0), (-1, -1), 0.6, RULE),
                            ("LEFTPADDING", (0, 0), (-1, -1), 6),
                            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                            ("TOPPADDING", (0, 0), (-1, -1), 5),
                            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                        ]))
            fl.append(KeepTogether([tab]))
        elif kind == "hr":
            fl.append(Spacer(1, 4))
        elif kind == "table":
            rows = txt
            head = [Paragraph(inline(c), S["cellh"]) for c in rows[0]]
            body = [[Paragraph(inline(c), S["cell"]) for c in r] for r in rows[1:]]
            n = max(2, len(rows[0]))
            widths = [W * 0.16] + [W * 0.84 / (n - 1)] * (n - 1)
            fl.append(Table([head] + body, colWidths=widths, repeatRows=1,
                            style=TableStyle([("BACKGROUND", (0, 0), (-1, 0), TEAL),
                                              ("GRID", (0, 0), (-1, -1), 0.4, RULE),
                                              ("VALIGN", (0, 0), (-1, -1), "TOP"),
                                              ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, PAPER]),
                                              ("LEFTPADDING", (0, 0), (-1, -1), 3.5),
                                              ("RIGHTPADDING", (0, 0), (-1, -1), 3.5),
                                              ("TOPPADDING", (0, 0), (-1, -1), 3),
                                              ("BOTTOMPADDING", (0, 0), (-1, -1), 3)])))
            fl.append(Spacer(1, 4))
    return fl


def draw_cover(c, doc):
    c.saveState()
    c.setFillColor(PAPER); c.rect(0, 0, A4[0], A4[1], fill=1, stroke=0)
    c.setFillColor(DEEP); c.rect(0, A4[1] - 11 * mm, A4[0], 11 * mm, fill=1, stroke=0)
    c.setFillColor(MIST); c.setFont("WQY", 7)
    c.drawString(16 * mm, 270 * mm, "MASTER KEY AGENT  ·  DOSSIER")
    c.setFillColor(DEEP); c.setFont("WQY", 24)
    c.drawString(16 * mm, 252 * mm, "角色與動作集")
    c.setFillColor(TEAL); c.setFont("WQY", 10.5)
    c.drawString(16 * mm, 235 * mm, "十四式動作 · 表情 · 道具 · 呼吸節奏")
    c.setStrokeColor(RULE); c.setLineWidth(0.8)
    c.line(16 * mm, 229 * mm, A4[0] - 16 * mm, 229 * mm)
    lead = ("一名以金杖與翼耳為記的萬能代理：白軍裝、深青領口、金月桂刺繡。"
            "本冊收錄十四式可重現的動作設定——姿態、視線、呼吸與節奏，"
            "連同表情、道具與生成規範，作為形象一致的施工圖。")
    st = ParagraphStyle("lead", fontName="WQY", fontSize=9.2, leading=15,
                        textColor=colors.HexColor("#33474f"), wordWrap="CJK", alignment=TA_JUSTIFY)
    p = Paragraph(lead, st)
    _w, _h = p.wrap(90 * mm, 400 * mm); p.drawOn(c, 16 * mm, 228 * mm - _h)
    c.setFillColor(MIST); c.setFont("WQY", 7.2)
    c.drawString(16 * mm, 173 * mm, "目錄")
    ty = 165 * mm
    for n, t in enumerate(TOC, 1):
        c.setFillColor(TEAL); c.setFont("WQY", 7.2)
        c.drawRightString(22 * mm, ty, "%02d" % n)
        c.setFillColor(INK); c.setFont("WQY", 7.8)
        lab = t if len(t) <= 22 else t[:21] + "…"
        c.drawString(25 * mm, ty, lab)
        ty -= 6.0 * mm
    hero = crop("assets/portraits/silver-00-short.png", 720, 1.0)
    hx, hy, hs = 110 * mm, 100 * mm, 84 * mm
    c.setStrokeColor(RULE); c.setLineWidth(0.6)
    c.rect(hx - 1.5 * mm, hy - 1.5 * mm, hs + 3 * mm, hs + 3 * mm, fill=0, stroke=1)
    c.drawImage(hero, hx, hy, hs, hs, preserveAspectRatio=True, mask="auto")
    c.setFillColor(MIST); c.setFont("WQY", 7)
    c.drawCentredString(hx + hs / 2, hy - 7 * mm, "形象定版 v4 · 短髮")
    facts = [("14", "式動作"), ("5", "張肖像"), ("3", "種表情"), ("1", "張速查表")]
    x = 16 * mm
    for num, lab in facts:
        c.setFillColor(TEAL); c.setFont("WQY", 19); c.drawString(x, 70 * mm, num)
        c.setFillColor(INK); c.setFont("WQY", 7.6); c.drawString(x, 62 * mm, lab)
        x += 36 * mm
    c.setStrokeColor(RULE); c.line(16 * mm, 52 * mm, A4[0] - 16 * mm, 52 * mm)
    c.setFillColor(MIST); c.setFont("WQY", 7)
    c.drawString(16 * mm, 40 * mm, "dingjun1028.github.io/JunAiKey-Dashboard/character/")
    c.drawRightString(A4[0] - 16 * mm, 40 * mm, "2026-12")
    c.restoreState()

def build_part(name, story, title, cover=False):
    path = PARTS / name
    doc = SimpleDocTemplate(str(path), pagesize=A4,
                            leftMargin=0 if cover else 16 * mm,
                            rightMargin=0 if cover else 16 * mm,
                            topMargin=0 if cover else 18 * mm,
                            bottomMargin=0 if cover else 16 * mm,
                            title=title, author="DingJun", subject="JunAiKey 角色與動作集")
    doc.build(story, onFirstPage=draw_cover if cover else header_footer,
              onLaterPages=header_footer)
    return path


def cards_story():
    data = json.loads((ROOT / "data" / "actions.json").read_text(encoding="utf-8"))
    acts = data["actions"]
    sub = {"listen": "assets/body/silver-model-02-brief-badge.jpg",
           "negotiate": "assets/body/silver-action-03-stand-tablet.jpg",
           "audit": "assets/sheets/silver-line-03-clipboard.jpg"}
    rows, cells = [], []
    for a in acts:
        rel = sub.get(a["id"], a.get("source", "assets/body/amber-face-comm.jpg"))
        src = crop(rel, 560, 3 / 4, (0.03, 0.01, 0.03, 0.03))
        cell = [Image(src, width=56 * mm, height=74.7 * mm),
                Paragraph(esc(a["name"]), S["cn"]),
                Paragraph(esc(a["en"]), S["ce"]),
                Paragraph(kinsoku(a["notice"], 7.6, 156), S["cp"])]
        cells.append(cell)
        if len(cells) == 3:
            rows.append(cells); cells = []
    if cells:
        rows.append(cells + [[]])
    style = [("VALIGN", (0, 0), (-1, -1), "TOP"),
             ("BACKGROUND", (0, 0), (-1, -1), colors.white),
             ("LINEBELOW", (0, 0), (-1, -2), 0.4, RULE),
             ("LEFTPADDING", (0, 0), (-1, -1), 4), ("RIGHTPADDING", (0, 0), (-1, -1), 4),
             ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 6)]
    note = ("＊ 通訊／交涉／查核三式之插圖以銀版示意；琥珀版為委託方變體，"
            "完整素材見網站與 assets/ 目錄。")
    return flow_blocks([("h2", "附錄 Ａ · 角色卡與動作集")]) + [Paragraph(note, S["cap"]), Spacer(1, 5)] + \
        [Table(rows, colWidths=[W / 3] * 3, style=style)]


def table_story():
    data = json.loads((ROOT / "data" / "actions.json").read_text(encoding="utf-8"))
    acts = data["actions"]
    rows = [["編號", "名稱", "分類", "形式", "節奏"]]
    for a in acts:
        rows.append([a["id"], a["name"], str(a.get("cat", "")), str(a.get("form", "")),
                     str(a.get("cycle", ""))])
    return flow_blocks([("h2", "附錄 Ｂ · 動作速查表"), ("table", rows)])


def gallery_story():
    files = sorted(p for p in (ROOT / "assets" / "portraits").glob("silver-*")
                   if p.suffix.lower() in (".png", ".jpg", ".jpeg"))[:6]
    cells, row = [], []
    for i, p in enumerate(files, 1):
        rel = str(p.relative_to(ROOT))
        cell = [Image(crop(rel, 480, 4 / 3), width=54 * mm, height=40.5 * mm),
                Paragraph("圖 %d" % i, S["cap"])]
        row.append(cell)
        if len(row) == 3:
            cells.append(row); row = []
    if row:
        cells.append(row)
    style = [("VALIGN", (0, 0), (-1, -1), "TOP"),
             ("LEFTPADDING", (0, 0), (-1, -1), 3), ("RIGHTPADDING", (0, 0), (-1, -1), 3),
             ("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 6)]
    return flow_blocks([("h2", "附錄 Ｂ · 肖像圖庫")]) + \
        [Table(cells, colWidths=[W / 3] * 3, style=style)]


def merge_parts(parts):
    import io
    w = PdfWriter()
    for p in parts:
        w.append(PdfReader(str(p)))
    total = len(w.pages)
    buf = io.BytesIO()
    c = rl_canvas.Canvas(buf, pagesize=A4)
    for i in range(1, total + 1):
        if i > 1:
            c.setFont("WQY", 7.2); c.setFillColor(MIST)
            c.drawCentredString(A4[0] / 2, 9 * mm, "%d / %d" % (i, total))
        c.showPage()
    c.save(); buf.seek(0)
    stamp = PdfReader(buf)
    for i, page in enumerate(w.pages):
        page.merge_page(stamp.pages[i])
    out = OUT / "character-a4.pdf"
    with open(out, "wb") as f:
        w.write(f)
    return out, total


def main():
    for f in IMG.glob("*.jpg"):
        f.unlink()
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    blocks = md_blocks(readme)
    TOC[:] = [re.sub(r"^\d+\.\s*", "", t) for k, t in blocks if k == "h2"][:12]
    parts = [build_part("00-cover.pdf", [Spacer(1, 1)], "封面", cover=True),
             build_part("01-body.pdf", flow_blocks(blocks), "正文"),
             build_part("02-cards.pdf", cards_story(), "角色卡"),
             build_part("03-gallery.pdf", gallery_story(), "圖庫")]
    out, total = merge_parts(parts)
    print("pdf", out, total, "pages", out.stat().st_size, "bytes", flush=True)
    verify_text_layer(out)


def verify_text_layer(path):
    from pypdf import PdfReader
    from fontTools.ttLib import TTFont
    cmaps = []
    for f in (FONT, BULLET_FONT):
        cm = set()
        for t in TTFont(str(f))["cmap"].tables:
            cm |= set(t.cmap)
        cmaps.append(cm)
    r = PdfReader(str(path))
    bad, weird = set(), set()
    for page in r.pages:
        t = page.extract_text() or ""
        for c in t:
            if c in "\n\t\r":
                continue
            if ord(c) < 32 or ord(c) == 127 or c == "\ufffd":
                weird.add(c)
                continue
            if not any(ord(c) in cm for cm in cmaps):
                bad.add(c)
    if weird or bad:
        raise SystemExit("PDF text layer: controls=%r missing=%r" % (weird, sorted(bad)[:30]))
    print("text layer ok", len(r.pages), "pages", flush=True)


if __name__ == "__main__":
    main()
