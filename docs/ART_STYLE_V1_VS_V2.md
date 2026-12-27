# OmniCitadel & OmniCard 美術風格版本紀錄：V1 vs V2 vs V3 比較與融合設計

> **紀錄日期**：2026-12-27  
> **V1 基準**：倉庫現行實作（`main` `590258e` + PR #40 `e37d84d`）  
> **V2 基準**：`omnicitadel_system_design_document.md`（v1.0）與 `OmniCard_TCG-遊戲攻略設定集白皮書-2026-12-23.pdf`（規則 v2.2.0，正典倉庫 `main b26f4f4`）  
> **V3 基準**：結合 V1 戲劇張力・不截斷排版・寬幅響應式，與 V2 羊皮紙去焦慮・深翡翠主色・四重編碼陣營框・雙版卡背的融合設計規格。

---

## 一、三版視覺示意圖並列比較

| V1（現行：深色夜幕 × 稀有度發光卡） | V2（規範：光亮扁平風琴 × 簡圖印章卡） | V3（融合：雙軌羊皮紙 × 四重編碼不截斷） |
| :---: | :---: | :---: |
| ![V1 美術風格示意](./assets/art-style-v1.jpg) | ![V2 美術風格示意](./assets/art-style-v2.jpg) | ![V3 美術風格示意](./assets/art-style-v3.jpg) |
| 深色背景強化 RPG 儀式感與閃卡光暈，但視覺重量較重、缺少陣營框無障礙編碼。 | 暖象牙羊皮紙＋深翡翠極度沉穩耐看，但固定高度與單行截斷容易壓縮長文與卡面細節。 | 保留羊皮紙與深翡翠主軸，將青色保留給 AI 精靈能量，卡片結合 3px 金邊與四重編碼並支援自然撐高不截斷。 |

> 註：以上三張示意圖為美術風格方向概念圖，實際線上實作仍以倉庫 [input.css](file:///home/antigravity/DingJun1028/JunAiKey-Dashboard/esggo-sync-worker/src/styles/input.css) 與正典 WebP 卡圖（`./cards/*.webp`）為準。

---

## 二、V1 vs V2 vs V3 完整比較表

| 面向 | V1（現行實作） | V2（設計書 v1.0 ＋ 白皮書 v2.2.0） | V3（融合建議版） |
| :--- | :--- | :--- | :--- |
| **整體氛圍與底色** | 深褐黑夜幕背景 `#171511`＋羊皮紙立體懸浮主框（`#f6f0e2`）＋動態天氣光暈 | 全域暖象牙羊皮紙 `#FFF9ED` 光亮模式，完全扁平、無深色外框 | **預設 V2 暖象牙羊皮紙 `#FFF9ED` 亮色為主**，保留右上角 **V1 深色聖殿切換鍵**（`data-theme="dark"`），兼顧日間閱讀與夜間專注 |
| **主操作色與能量色** | 金 `#c9a14a` ＋ 青 `#00a8c6`（支援四形態變色） | 植物深翡翠 `#00362A` 主色 ＋ 古董黃銅 `#B8860B` 點綴 ＋ 赤陶青銅 `#673C2A` 警示 | **深翡翠 `#00362A` 統一負責主操作、黃銅 `#B8860B` 負責框架與徽章、赤陶 `#673C2A` 負責 Q1 警示**；**V1 青色 `#00a8c6` 專屬於萬能精靈 AI 與活躍能量焦點** |
| **容器與陰影** | 強陰影 `0 22px 54px`、毛玻璃 `blur(12px)`、直式拱框 | 扁平 1px 細線框（`#C0C9C3`）、微弱黃銅內光暈（`ring-1`），禁用厚陰影 | 採 **1px 黃銅／灰綠細線框＋輕量化微陰影**（`0 8px 24px rgba(42,36,28,0.08)`），底部保留 V2 **三層褶皺書背**辨識度 |
| **版面尺度與視口** | 桌機寬幅雙欄（最高 `1440px`）＋行動滿版 | Mobile-First `max-w-[390px]`、鎖定 `h-[564px] shrink-0 overflow-hidden` | **雙軌響應式**：行動端維持單手好點的大觸控區；**桌機端保留 V1 雙欄寬景**（主城＋精靈指揮面板），**不鎖死內容區高度** |
| **導覽與資訊架構** | 9-Tab 底部列（含中央浮起青色精靈）＋各 Tab 獨立頁／彈窗 | 9×5 風琴矩陣（起・承・轉・合・結＋`× 回中樞`）；2×3 簡圖印章卡左移展開子頁 | 沿用 **9-Tab 底部列＋中央浮起精靈球（青×黃銅雙環）**；高頻首頁採用 **2×3 簡圖印章卡**快速入口，子頁展開後支援完整捲動與返回 |
| **字體三聲部** | `Noto Serif TC` ＋ `Noto Sans TC` ＋ 系統 `ui-monospace` | `Cormorant Garamond` ＋ `Noto Sans TC` ＋ `JetBrains Mono`（`tabular-nums`） | **完整採用 V2 字體三聲部**：英文主標 `Cormorant Garamond`、繁體中文 `Noto Sans TC`、數值倒數 `JetBrains Mono`（`tabular-nums`） |
| **TCG 卡面框體** | 6 階稀有度邊框色（`C`/`R`/`SR`/`SSR`/`UR`/`SEC`）＋ `.tcg-foil-card` 閃卡 hover | **44 組陣營框四重無障礙編碼**：主色 hex＋6 種徽記框形＋6 種紋樣＋徽記字（副色 `#F5ECD7`、徽記底 `#F7F0DC`） | **四重編碼為主體＋微弱稀有度光澤**：以 V2 陣營框與一體成型 3px 金邊作為識別核心，並保留 V1 SSR/UR/SEC 輕量 hover 虹光（不搶色、不影響色弱辨識） |
| **卡面解剖與長文** | 彈性排版（插畫固定高度、文字下方自然展開） | `5:7`（`750×1050px`）、版式 `12/48/28/12`（插畫 48%、永不遮字） | 以 `12/48/28/12` 為**視覺基準比例**，**結合 PR #40 Grid 疊層**：文字區採 `min-height` 而非固定裁切高度，長規則／buff 完整換行不遮字 |
| **卡背與引用規範** | 單一金封卡背；部分簡寫卡名 | 雙版卡背（主牌庫 `#0F172A`／覺醒 `#F8FAFC`）；一律「**池別＋卡號＋卡名**」 | **100% 採用 V2 正典**：雙版卡背、統一「池別＋卡號＋卡名」、厳守「奉獻」非「犧牲」、「封緘＝Seal」、「荷米斯 ≠ 荷魯斯」 |
| **跨頁／列印不截斷** | PR #40 已移除截斷、PNG 動態高度、`.no-break-inside`＋`@media print` | 簡圖印章卡強調單行精簡防溢位 | **分層防截斷原則**：僅「2×3 簡圖印章卡入口」維持精簡單行；**漫畫（含匯出 PNG）、獎勵 3D 翻牌、Vault 圖鑑與戰報一律保留 V1（PR #40）自然換行與防跨頁截斷** |

---

## 三、V3 建議 Design Tokens 草案（供實作對齊）

```css
/* V3 Hybrid Sovereign Art Nouveau — 預設光亮羊皮紙 */
.citadel-shell[data-theme="v3-light"] {
  /* 背景與紙材 */
  --surface-canvas: #FFF9ED;      /* V2 暖象牙羊皮紙 */
  --surface-card: #FFFFFF;        /* 風琴主體亮白 */
  --surface-stamp: #FAF3E5;       /* 簡圖印章卡底色 */
  --surface-ivory: #F5ECD7;       /* V2 卡框統一副色 */
  --surface-badge-bg: #F7F0DC;    /* V2 徽記統一底色 */

  /* 品牌與語意主色 */
  --primary: #00362A;             /* V2 植物深翡翠（主操作） */
  --brass: #B8860B;               /* V2 古董黃銅（框線與徽章） */
  --brass-tint: #FFEFD7;          /* V2 黃銅淺底（連勝／回中樞） */
  --urgent: #673C2A;              /* V2 赤陶青銅（Q1 特急） */

  /* V1 保留：萬能精靈 AI 專屬能量色 */
  --ai-cyan: #00A8C6;
  --ai-cyan-dark: #006F85;

  /* 細線與輕量化陰影 */
  --border-hairline: #C0C9C3;
  --elevation-soft: 0 8px 24px rgba(42, 36, 28, 0.08);

  /* 字體三聲部 */
  --font-display: "Cormorant Garamond", "Noto Serif TC", Georgia, serif;
  --font-ui: "Noto Sans TC", -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
}

/* 保留 V1 夜間模式切換（可選） */
.citadel-shell[data-theme="v1-dark"] {
  --surface-canvas: #171511;
  --surface-card: #F6F0E2;
  --brass: #C9A14A;
}
```

---

## 四、建議的 V1 → V3 漸進落地順序

1. **階段 1（已完成基礎）**：PR #40 去截斷、動態高度 PNG 漫畫、Grid 3D 翻牌、`.no-break-inside` 與 `@media print` 保護。
2. **階段 2（低風險・正典與字體）**：引入 `Cormorant Garamond` 與 `JetBrains Mono`，統一卡牌引用格式為「池別＋卡號＋卡名」，並將翻牌卡背改為雙版（`#0F172A`／`#F8FAFC`）。
3. **階段 3（最有感・V3 卡面）**：導入 44 組陣營框四重編碼 Token（主色 hex＋6 框形＋6 紋樣＋徽記字），同時保留稀有度輕量光澤與自然撐高不截斷。
4. **階段 4（外殼雙主題）**：以 `v3-light` 為預設主色（`#FFF9ED` / `#00362A` / `#B8860B`），保留右上角切換回 `v1-dark` 夜幕模式的開關。
