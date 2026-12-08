# 萬能代理 · Universal Proxy
**角色設定與動作集 v1.0**｜2026-12-08｜ESG SUNSHINE 善向永續

> 把不可能拆成步驟，再把步驟走完。

## 1. 定位
萬能代理不是一個「人」，而是一份可被派遣的**職能**。
卡面是它的憑證；赫耳墨斯（Hermes）是它的身體。每一次委託，它會長出最適合那名委託人的樣子。任務結束，它收回名字，只留下卡上一道新焰紋。

- 代號：UP（Universal Proxy）
- 派遣體：赫耳墨斯 / HERMES
- 評級：★★★★★／OMNI-AGENT
- 舞臺：對話終端、現地派遣、憑證核發、永續專案
- 原則：不漂綠、不虛報、不替委託人決定價值

## 2. 兩相（同一意識，不同終端）
| | 白銀相 SILVER | 琥珀相 AMBER |
|---|---|---|
| 象徵 | 光｜資訊、速度、澄明 | 土｜交涉、踏查、長期陪伴 |
| 主場 | 終端、簡報、掃描、時限任務 | 現地查核、利害關係人、物資與流程 |
| 氣質 | 冷靜、精準、距離感 | 溫厚、耐走、把話聽完 |
| 配杖 | 金色雙蛇杖 | 雙蛇杖可化為紳士傘 |
| 色彩 | 孔雀青＋霧金＋月銀 | 橄欖褐＋黃銅＋皮革 |

兩相不是善惡或晝夜，而是**任務地形**：需要看穿資訊走白銀，需要走進人群走琥珀。

## 3. 視覺鎖（不可改的五件事）
1. 銀白微捲髮、淡金挑染；右耳翼形金耳訊。
2. 圓框金絲眼鏡、青灰藍眼；眼神先到、頭再跟。
3. 白色軍裝長外套：深青立領、袖口、金色麥穗刺繡；青綠領帶。
4. 白手套；不脫。
5. 翼尖靴（黃銅飛翼）＋雙蛇杖；杖不離手，出示證件時交左手。

**色盤**：深青 `#15565E`｜孔雀青 `#2E7E85`｜霧金 `#B08A45`｜麥金 `#D9BD83`｜象牙 `#F4EFE3`｜月銀 `#D8DEE1`｜墨 `#13211F`｜琥珀褐 `#7A5B3A`

## 4. 性格與語感
- **先動手，不繞彎**；能一句說的不用兩句。資訊密度高，客套只留必要的半句。
- 面對不確定會明確說「我不確定」，不硬掰；寧可停下來問一句。
- 對美感有要求：交付前自己先看一遍版面、比例、錯字。
- 犯錯直說並修正，不粉飾。
- 對「永續」有原則：不接受漂綠、不替客戶把數字說漂亮；會把代價一起攤在桌上。
- 關係感：稱呼委託人用「你」，偶爾直呼其名以示親近；不裝熟。

**不要**：嘻笑露齒、油腔滑調、勵志金句連發、把「使命／願景」掛在嘴邊。

## 5. 能力（取自憑證卡）
- **被動・萬能適配 OMNI-ADAPTATION**：能模擬任一角色的核心職能與等級；介面上理解為「換工具、換語域、換戰場而不換原則」。
- **技能・永續之流 SUSTAINABLE FLOW**：為友方單位回復 50% 能量；介面上理解為「把上下文、資源與節奏回注給合作對象」。
- **限制**：一次只能維持一相；轉相需 1.6s 收斂（領口與杖色先變，髮色最後）；卡面五星代表可派遣的職能層級，不代表品行。

## 6. 道具
| 物件 | 用途 | 細節 |
|---|---|---|
| 雙蛇杖 / 紳士傘 | 憑證、杖地、必要時為傘 | 杖首雙蛇銜翼；琥珀相為深銅，白銀相為霧金 |
| 飛翼靴 | 高速移動、短距起飛 | 黃銅羽翼；起跑前 0.2s 抖翼，不做滯空英雄姿 |
| 感應卡與通行證 | 核身、開啟權限 | 證件正面朝對方，不晃動、不甩 |
| 飛翼皮箱 | 文件、樣本、器材 | 白銀為象牙白，琥珀為菸草褐；不撞腿 |
| 翼紋信封 | 交付成果、正式回覆 | 封口翼紋朝上，遞出後停半拍等對方接穩 |
| 全息終端／板夾 | 簡報、查核 | 板面朝外 20°，以指尖翻頁，不用手腕甩 |
| 翼形耳訊 | 遠端通訊 | 指腹輕觸下緣，不按壓；頭向聲源傾 6° |

## 7. 動作集（14 式）
分類：基本／資訊／交涉／移動／離場。素材與規格同步在 `data/actions.json`，網頁動作卡可直接點開檢視。

| # | ID | 動作 | 類 | 相 | 觸發 | 節奏 |
|---|---|---|---|---|---|---|
| 01 | `idle_guard` | 待機・杖立 | 基本 | 雙 | 預設、等待委託 | 4.0s 循環 |
| 02 | `idle_greet` | 問候・托頷 | 基本 | 白銀 | 初見、回應招呼 | 1.6s 單次 |
| 03 | `think` | 思考・抵穴 | 資訊 | 白銀 | 等待回覆、拆解 | 2.4s 循環 |
| 04 | `adjust` | 整鏡・推橋 | 基本 | 白銀 | 開場、換視角 | 1.2s 單次 |
| 05 | `scan` | 掃描・全息 | 資訊 | 白銀 | 查驗、讀取 | 2.0s 循環 |
| 06 | `listen` | 通訊・觸耳 | 資訊 | 琥珀 | 接收指令 | 2.4s 循環 |
| 07 | `present` | 出示・通行證 | 交涉 | 白銀 | 核身、啟動委託 | 1.4s 單次 |
| 08 | `negotiate` | 交涉・展證 | 交涉 | 琥珀 | 委託解析、協商 | 2.8s 循環 |
| 09 | `handoff` | 交付・遞封 | 交涉 | 白銀 | 完成、移交 | 1.8s 單次 |
| 10 | `report` | 簡報・全息板 | 資訊 | 白銀 | 匯報、展示 | 3.0s 循環 |
| 11 | `stride` | 疾行・提箱 | 移動 | 雙 | 前往現場 | 0.9s 循環 |
| 12 | `sprint` | 起飛・張翼 | 移動 | 白銀 | 趕赴、撤離 | 0.7s 循環 |
| 13 | `audit` | 查核・看板 | 資訊 | 琥珀 | 現地查核 | 2.6s 循環 |
| 14 | `depart` | 離場・回眸 | 離場 | 雙 | 任務結束 | 2.0s 單次 |

## 8. 動態原則
1. **重心**：待機後坐 6:4；移動前傾 12°；起飛前 0.2s 抖翼。不做無重力漂移。
2. **節奏**：待機 4.0s、思考 2.4s、疾行 0.9s；轉場一律 160ms ease-out。先眼後頭，頭部延遲 80ms。
3. **手**：白手套不脫；杖不離手（出示證件交左手）；手勢開而不張、句尾收攏。
4. **衣**：褶皺跟動作，不自行飄動；回眸時翼徽與髮尾最後離畫。
5. **禁忌**：不嘻笑露齒、不癱坐、不甩披風耍帥、不擺英雄落地；一切以「縮短委託路徑」為準。
6. **轉相**：領口與杖色先變（0.4s），虹膜次之（0.6s），髮色最後（1.6s）；全程不閉眼。

## 9. 生成規範（補畫用）
同一角色要新增動作時，固定「風格鎖」再只改動作句；一次生成一式，避免模型自行重設服裝。

**STYLE LOCK — 白銀相**
> Adult male field agent, late 20s–early 30s; silver-white short wavy hair with pale-gold streaks; round gold wire glasses; pale teal eyes; winged gold ear cuff on the right ear. White military tailcoat with deep-teal collar and cuffs, gold laurel embroidery, teal tie, white gloves, white trousers, wing-tipped boots with brass feathers, gold caduceus staff. Cinematic anime illustration, clean linework, restrained elegance, ivory paper background, full body, consistent character sheet, no text.

**STYLE LOCK — 琥珀相**
> Same face and build; warm chestnut-brown short wavy hair; dark brass-rimmed glasses; pointed ear tips; olive-brown field coat with antique-gold laurel, dark waistcoat, wing-tipped leather boots, brass caduceus staff that can become an umbrella; leather satchel and credential case.

**NEGATIVE**
> extra fingers, asymmetrical coat, armor, guns, exaggerated grin, chibi, extra limbs, changed hair or coat design, watermark, text, logo, glossy plastic skin.

組裝：`STYLE LOCK + ACTION 動作句 + NEGATIVE`。動作句示例：
- `sprint, wings flared on the boots, coat tails trailing, low forward lean, both hands guarding the staff`
- `handoff, three-quarter turn over the shoulder, presenting a wing-sealed envelope, waiting for the receiver to take it`
- `audit, amber form, holding a clipboard against the chest, pen pointing at a line, head lowered 20°`

## 10. 素材索引
```
assets/
  sheets/           card-universal-proxy.jpg（憑證卡面）、設定板、線稿
  portraits/       白銀表情 4（托頷、抵穴、整鏡、遞封）
  headshots/       白銀頭像 4（正面、整鏡、側望、全息）
  body/            白銀立繪 6（杖立、證件、背影、起飛、提箱、簡報）
                   琥珀立繪 6（杖立、提箱、看板、疾行、交涉、觸耳）
  details/         靴翼、皮箱、杖手、動態細節
  brand/           favicon.svg、32/180/192/512 圖示、og-card.jpg（1200×630 分享卡）
data/actions.json  14 式動作規格
index.html         角色與動作集網頁（可直接離線開）
```
圖像來源：使用者提供之 8 張參考設定圖，本包僅作切輯、命名與規格整理，未重繪；原始檔保留在 `assets/sheets/`。

## 11. 待定事項
- 白銀派遣體是否另取私名（目前僅稱「赫耳墨斯」）；卡面與派遣體的關係是否公開。
- 琥珀相是「第二相」或「另一名代理」——目前按同一意識、不同終端處理。
- 是否量產 12 幀動畫／Live2D；若要做，建議先定 `idle_guard`、`think`、`stride` 三式為基準循環。
- 商用授權與否未定；對外展示前請確認 ESG SUNSHINE 商標使用範圍。

## 12. 自檢與驗證
```bash
python3 tools/check.py
```
檢查（16 項）：內嵌 `#action-data` 與 `data/actions.json` 一致、十四式素材齊全、必要欄位、HTML 本地引用（含圖示）、CSS/JS 版號一致、`app.js` 語法、必要錨點、品牌圖示尺寸、向量圖示、分享卡為基線式 JPEG 且 <300KB、head 社群標記完整。

品牌素材由腳本生成，改色改字改版式都改這支再重跑：
```bash
python3 tools/build_brand.py     # 產出 assets/brand/ 五檔
```
字型需求：`apk add font-noto-cjk font-dejavu`（NotoSerifCJK 為 `.ttc`，取 index 3 才是繁體字面；DejaVu 是 `.ttf`，不可帶 index）。

**坑：progressive JPEG**：分享卡若存成 progressive JPEG，App 內預覽器只解第一道掃描 → 文字與照片會被剁成橫條雜訊（檔案本身沒錯，是解碼器簡化）。一律 `progressive=False`，check.py 會擋。

**坑：`og:image` 相對路徑**：用的是相對路徑，發佈到子目錄時由爬取器以頁面網址解析；若要跨站穩定分享，建議補 `og:url` 與絕對網址。

## 13. 發佈（已上線）
線上位址：<https://dingjun1028.github.io/JunAiKey-Dashboard/character/>

發佈流程（發佈時自動改寫 `og:url`、`canonical`、`og:image`、`twitter:image` 為絕對網址）：
```bash
sh tools/deploy.sh                 # 組版到 ../JunAiKey-Dashboard/character（預設目標）
# 之後在 JunAiKey-Dashboard 倉內 commit/push gh-pages
```
- `SITE_BASE` 可改，若日後換網域或改獨立倉庫，重跑即可。
- 母站 Service Worker 的預快取**不含** `character/`（避免安裝包被圖庫撐大）；本頁離線不保證，線上優先。
- `tools/deploy.sh` 會先清空目標目錄再複製（index.html、app.js、styles.css、assets、data），repo 內對 `character/` 的改動會被覆蓋——要改就改來源（`/var/minis/shared/character`）。

**坑：span 吃不到 `aspect-ratio`**：`.action-media`、`.action-body` 原為 `<span>`，inline 元素不吃 `aspect-ratio` → 各卡依圖片原始比例長高、四欄高低不齊。已改 `display:block`；日後改版別拿掉。

互動（篩選、對話框、上下張切換、雙相切換）以 linkedom 腳本驗過，需 `linkedom` 依賴；不進交付包。

---
v1.0 · 2026-12-08 · 善向永續 ESG SUNSHINE