#!/usr/bin/env python3
"""Build the A4 print edition: build/character-a4.pdf from README.md + data/actions.json."""
from pathlib import Path
import json
import markdown
from weasyprint import HTML

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "build"


def acts_data():
    d = json.loads((ROOT / "data" / "actions.json").read_text("utf-8"))
    return d["actions"] if isinstance(d, dict) else d


def esc(s):
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def cards_html(acts):
    out = []
    for a in acts:
        out.append(
            '<figure class="card"><img src="%s" alt="%s">'
            '<figcaption><span class="no">%s</span><b>%s</b> <i>%s</i>'
            '<p>%s</p></figcaption></figure>'
            % (a["source"], esc(a["name"]), esc(a["cat"]), esc(a["name"]),
               esc(a["en"]), esc(a["notice"])))
    return "\n".join(out)


def table_html(acts):
    rows = []
    for a in acts:
        rows.append(
            "<tr><td>%s</td><td>%s</td><td>%s</td><td>%s</td><td>%s</td></tr>"
            % (esc(a["cat"]), esc(a["name"]), esc(a["trigger"]),
               esc(a["cycle"]), "兩相" if a["form"] == "both" else a["form"]))
    return ("<table class=\"quick\"><thead><tr><th>類別</th><th>動作</th>"
            "<th>觸發</th><th>節奏</th><th>形態</th></tr></thead><tbody>%s</tbody></table>"
            % "\n".join(rows))


def gallery_html(chain):
    return "\n".join('<img class="g" src="%s" alt="">' % p for p in chain)


def cover_html():
    lead = ("同一個意識，兩具終端：白銀相（終端）與琥珀相（現場）。"
            "本冊收錄視覺鎖、性格語感、能力、道具、十四式動作與生成規範，供補畫、建模與動態實作對照。")
    return """
<section class="cover">
  <div class="brand">UNIVERSAL PROXY · CHARACTER BIBLE</div>
  <h1>萬能代理<br><span>角色與動作集</span></h1>
  <img class="hero" src="assets/brand/og-card.jpg" alt="萬能代理主視覺">
  <p class="lead">%s</p>
  <div class="facts">
    <div><b>14</b><span>動作式</span></div>
    <div><b>2</b><span>相</span></div>
    <div><b>7</b><span>視覺鎖</span></div>
    <div><b>A4</b><span>列印版</span></div>
  </div>
  <div class="cover-foot">JunAiKey · 2026-12 · 非賣品 · 內部設定資料</div>
</section>
""" % esc(lead)


CSS = """
@page {
  size: A4;
  margin: 18mm 16mm 16mm 16mm;
  @bottom-center { content: counter(page) " / " counter(pages); font: 8pt "Noto Sans CJK TC"; color: #8a9aa5; }
  @top-right { content: "萬能代理 · 角色與動作集"; font: 7.5pt "Noto Sans CJK TC"; color: #a9b6bf; }
}
@page cover { margin: 0; @bottom-center { content: none; } @top-right { content: none; } }
html { font-family: "Noto Serif CJK TC", serif; font-size: 9.6pt; line-height: 1.65; color: #1d2a30; }
body { margin: 0; }
h1, h2, h3 { font-family: "Noto Sans CJK TC", sans-serif; line-height: 1.25; }
h1 { font-size: 22pt; margin: 0 0 4mm; }
h1 span { font-size: 13pt; color: #2f6f7a; letter-spacing: .08em; }
h2 { font-size: 13.5pt; margin: 8mm 0 2.5mm; padding-bottom: 1.6mm; border-bottom: 1.2pt solid #1f4e5a; color: #14333b; break-after: avoid; }
h3 { font-size: 10.5pt; margin: 5mm 0 1.5mm; color: #1f4e5a; break-after: avoid; }
p { margin: 0 0 2.2mm; text-align: justify; }
ul { margin: 0 0 2.5mm; padding-left: 5mm; }
li { margin: 0 0 1mm; }
strong { color: #12343d; }
code { font-family: "DejaVu Sans Mono", monospace; font-size: 8.3pt; background: #eef4f5; padding: 0 .6mm; border-radius: 1mm; }
pre { background: #f2f6f7; border-left: 2.4pt solid #2f6f7a; padding: 2.5mm 3mm; font-size: 7.9pt; line-height: 1.45; white-space: pre-wrap; break-inside: avoid; }
pre code { background: none; padding: 0; }
table { border-collapse: collapse; width: 100%; font-size: 8.4pt; }
th, td { border-bottom: .5pt solid #cfdadf; padding: 1.3mm 1.6mm; text-align: left; }
thead th { background: #eaf1f2; font-family: "Noto Sans CJK TC"; font-weight: 600; }
tr { break-inside: avoid; }
.cover { page: cover; height: 297mm; padding: 22mm 18mm 16mm; box-sizing: border-box; background: #fbfaf7;
  display: flex; flex-direction: column; }
.cover .brand { font: 7.5pt "Noto Sans CJK TC"; letter-spacing: .28em; color: #5c7c85; margin-bottom: 8mm; }
.cover h1 { font-size: 30pt; letter-spacing: .04em; color: #12343d; margin-bottom: 8mm; }
.cover h1 span { display: block; font-size: 15pt; margin-top: 2mm; color: #2f6f7a; }
.cover .hero { width: 100%; border: .6pt solid #d9e2e4; }
.cover .lead { font-size: 10pt; margin: 7mm 0 0; color: #2c4048; }
.cover .facts { display: flex; gap: 6mm; margin-top: 7mm; }
.cover .facts div { flex: 1; border-top: 1.6pt solid #2f6f7a; padding-top: 2mm; }
.cover .facts b { display: block; font: 600 17pt "Noto Sans CJK TC"; color: #14333b; }
.cover .facts span { font: 8pt "Noto Sans CJK TC"; color: #5c7c85; letter-spacing: .1em; }
.cover .cover-foot { margin-top: auto; font: 7.5pt "Noto Sans CJK TC"; color: #7f939b; letter-spacing: .12em; }
.body { padding-top: 2mm; }
.body > h2:first-of-type { margin-top: 0; }
.cards { display: flex; flex-wrap: wrap; gap: 4mm; margin-top: 3mm; }
.card { width: 84mm; margin: 0; break-inside: avoid; border: .5pt solid #d5e0e3; background: #fbfcfc; }
.card img { width: 100%; height: 52mm; object-fit: contain; background: #f4f7f7; display: block; }
.card figcaption { padding: 2mm 2.6mm 2.4mm; font-size: 8.2pt; line-height: 1.5; }
.card .no { font: 7pt "Noto Sans CJK TC"; color: #5c7c85; letter-spacing: .1em; }
.card b { font-family: "Noto Sans CJK TC"; font-size: 9.2pt; }
.card i { font-size: 7pt; color: #6b8189; letter-spacing: .06em; font-style: normal; margin-left: 1.2mm; }
.card p { margin: .8mm 0 0; text-align: left; color: #33474f; }
.gal { display: flex; flex-wrap: wrap; gap: 3mm; margin-top: 3mm; }
.gal img { width: 60mm; height: 46mm; object-fit: cover; border: .5pt solid #d5e0e3; }
.appendix { break-before: page; }
.appendix:first-of-type { break-before: auto; }
.quick td:first-child { font-family: "Noto Sans CJK TC"; white-space: nowrap; }
"""


def main():
    acts = acts_data()
    readme = (ROOT / "README.md").read_text("utf-8")
    # 列印版只收錄設定正文本體，開發/發佈附註（§12 起）不進紙本
    readme = readme.split("\n## 12.")[0]
    lines = readme.splitlines()
    while lines and (lines[0].startswith("# ") or not lines[0].strip()):
        lines.pop(0)
    md = markdown.markdown("\n".join(lines), extensions=["tables", "fenced_code"],
                           output_format="html5")
    md = md.replace("<h2>7.", '<h2 id="acts">7.')
    gallery = []
    for d in ("headshots", "portraits", "details"):
        gallery += sorted(str(p.relative_to(ROOT)) for p in (ROOT / "assets" / d).glob("*.jpg"))
    html = """<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8">
<title>萬能代理 · 角色與動作集（A4 列印版）</title><style>%s</style></head><body>
%s
<div class="body">%s</div>
<section class="appendix"><h2>附錄 A · 十四式動作卡</h2>
<p>每張卡對應一個可實作動作：圖為造型與重心參考，文字為動態與觸發條件。</p>
<div class="cards">%s</div></section>
<section class="appendix"><h2>附錄 B · 動作速查表</h2>%s</section>
<section class="appendix"><h2>附錄 C · 表情與道具選輯</h2><div class="gal">%s</div></section>
</body></html>""" % (CSS, cover_html(), md, cards_html(acts), table_html(acts),
                   gallery_html(gallery[:10]))
    OUT.mkdir(exist_ok=True)
    import re
    imgs = sorted(set(re.findall(r'src="(assets/[^"]+)"', html)))
    html = re.sub(r'src="(assets/[^"]+)"', r'src="img/\1"', html)
    build_thumbs(imgs)
    (OUT / "print.html").write_text(html, "utf-8")
    pdf = OUT / "character-a4.pdf"
    HTML(string=html, base_url=str(OUT)).write_pdf(str(pdf))
    from pypdf import PdfReader
    n = len(PdfReader(str(pdf)).pages)
    print("PDF ok: %s  %d pages  %.1f KB" % (pdf, n, pdf.stat().st_size / 1024))


def build_thumbs(paths, max_px=620):
    from PIL import Image
    for rel in paths:
        src = ROOT / rel
        dst = OUT / "img" / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        im = Image.open(src).convert("RGB")
        im.thumbnail((max_px, max_px), Image.LANCZOS)
        im.save(dst, "JPEG", quality=84, progressive=False)

if __name__ == "__main__":
    main()
