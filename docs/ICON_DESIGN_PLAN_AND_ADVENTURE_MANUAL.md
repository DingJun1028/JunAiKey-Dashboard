# 《萬能元鑰・始源》程式 Icon 設計規劃書 ＆ 完全冒險手冊

> 版本：v12.0（2026-12-23 定版）｜適用系統：`OmniCitadel`（`esggo-sync-worker/src/client/`）  
> 核心原則：**「大量以統一 24×24 SVG Icon 取代冗長文字功能鍵、三處同字無障礙語意、長按 0.5 秒直達說明中心、危險操作強制文字＋二次確認」**

---

## 第一篇：程式 Icon 設計規劃書（Omni-Icon Design System）

### 1.1 視覺與幾何硬規範（Single Source of Truth）

全站 **50 枚 SVG 圖示**皆集中註冊於 `esggo-sync-worker/src/client/citadel/omniIconRegistry.ts`，並由 `OmniIcons.tsx` 統一渲染，杜絕雜亂 emoji 或不齊比例的外部圖片：

| 設計參數 | 正式規格 | 實作細節 |
|---|---|---|
| 畫布網格 (`viewBox`) | `0 0 24 24` | 所有路徑置於安全區 `2..22`，四周留白 2px |
| 筆畫寬度 (`strokeWidth`) | `1.8` | 搭配 `strokeLinecap="round"` 與 `strokeLinejoin="round"` |
| 尺寸階梯 (`size`) | `16 / 18 / 20 / 24 / 28` | 工具列與按鈕常態 `18–20px`；說明中心預覽 `28px` |
| 觸控熱區 (`Touch Target`) | `≥ 44×44px` | 所有 `.citadel-toolbar-icon` 與主操作按鈕均符合行動端 WCAG 2.2 觸控標準 |
| 狀態雙態填色 | 線稿 / 填滿 (`filled`) | 未選用純線稿；啟用／選中態加上 `currentColor` (`fillOpacity: 0.22` 或實心) |
| 三處同字規範 | `aria-label` = `title` = 說明頁標題 | `OmniIconButton` 自動從 `getIconLabel(icon, locale)` 取字，支援 `zh-TW / EN` 雙語 |
| 長按直達機制 | `480ms` 長按觸發 | 長按任一 `OmniIconButton` 即派發 `omnikey:open-icon-guide`，開啟說明中心並捲動高亮該圖示 |
| 危險動作鐵律 | **絕不純圖示化** | 刪除等不可逆操作統一使用 `SafeDeleteButton`：**紅色警示＋垃圾桶圖示＋文字並列＋3.5 秒二次確認** |

### 1.2 「何時純圖示 vs 何時保留文字」裁決準則

1. **全面圖示化區域（以 Icon 取代文字功能鍵）**：
   - 頂部全域工具列：指令面板、英雄星盤、難易度切換、寬景桌墊、新藝術戰報卡、音效、語系、匯出、匯入、說明中心、工作台（全數 44×44px SVG 圖示鍵）。
   - 萬能精靈全盤戰術雷達：最佳策略、下一步、戰況結算、卡牌解析（4 枚專用 AI SVG 圖示鍵＋極簡 3 字角標）。
   - 任務／契約／番茄鐘／煉金爐／符文列：簽收送達、暫緩封印、純銀破緘、習慣打卡、播放／暫停／結算、投入／轉任務／煉卡／歸檔、啟動集成／開啟外部通道。
2. **必保留簡短文字或徽章區域**：
   - 底部 5 大主導覽列（圖示＋2–4 字標籤，確保跨齡與初次造訪零迷航）。
   - 危險刪除鍵（`SafeDeleteButton`：圖示＋「刪除」→「確認刪除」）。
   - 具數值意義的資源膠囊（💎 水晶、🔷 法力、✨ 元素碎片、🌠 星盤碎片、難度倍率角標）。

### 1.3 全程式 50 枚 SVG Icon 總表（五大分組）

#### A. 導覽與主控（`nav` · 7 枚）
| Icon ID | 中文名稱 | 英文名稱 | 出現位置 | 核心作用 |
|---|---|---|---|---|
| `icon-nav-hub` | 主堡中樞 | Citadel Hub | 底部導覽列左一 | 檢視精靈形態、五大素質、每日抽牌、四大神域建設與核心捷徑 |
| `icon-nav-quests` | 特急件 | Quests | 底部導覽列左二 | 管理 3×5 戰術矩陣任務、自動星盤印記與每日習慣連鎖 |
| `icon-nav-oaths` | 奉獻契約 | Oaths | 底部導覽列中央 | 立約、兌現、冥河破緘與維度見證公開分享 |
| `icon-nav-brain` | 萬能智庫 | OmniNote Brain | 底部導覽列右二 | 萬能筆記 AI 編撰器、`#OmniTag`、知識分身與主堡日誌 |
| `icon-nav-vault` | 聖典寶庫 | Vault & Runes | 底部導覽列右一 | 異界符文插槽、124 張正典圖鑑、神器庫、48 印記與抽卡 |
| `icon-cmd-palette` | 快速指令面板 | Command Palette | 頂部工具列 | 開啟 `⌘K / Ctrl+K` 全站鍵盤指令搜尋與快速動作 |
| `icon-deck-toggle` | 精靈指揮儀 | Command Deck | 行動版中樞 | 行動裝置展開／收合三透鏡精靈指揮儀 |

#### B. 任務、遭遇與星盤（`quest` · 14 枚）
| Icon ID | 中文名稱 | 英文名稱 | 出現位置 | 核心作用 |
|---|---|---|---|---|
| `icon-quest-deliver` | 簽收送達 | Deliver Quest | 任務卡 / 契約卡 | 完成任務或兌現契約並發放 XP、對應素質與星盤碎片 |
| `icon-quest-seal` | 暫緩封印 | Seal / Defer | 任務卡 / 契約卡 | 暫緩任務或將契約移入冥河待日後破緘重啟 |
| `icon-quest-unseal` | 純銀破緘 | Silver Cane Unseal | 已封印任務列 | 發動純銀羽翼刺針手杖每週破緘並領取額外碎片 |
| `icon-habit-checkin` | 習慣打卡 | Habit Check-in | 姿態連鎖列表 | 完成今日習慣連鎖打卡、提升 VIT 與維持聖火連擊 |
| `icon-focus-play` | 開始番茄遠征 | Start Pomodoro | 指揮儀・精靈透鏡 | 啟動或繼續專注遠征倒數計時 |
| `icon-focus-pause` | 暫停番茄遠征 | Pause Pomodoro | 指揮儀・精靈透鏡 | 暫停專注倒數並保留剩餘進度 |
| `icon-focus-complete` | 結算專注獎勵 | Claim Focus Reward | 指揮儀・精靈透鏡 | 立即結算本輪專注遠征，獲得真實 XP、WIS 與法力回復 |
| `icon-oath-share` | 維度見證分享 | Share Witness | 奉獻契約列 | 公開發佈契約至維度見證板獲得見證加持 |
| `icon-tcg-draw` | 晨間戰場抽牌 | Draw Daily Battlefield | 戰場環境橫幅 | 抽取今日 1 張戰場環境卡與 3 張策略破局手牌 |
| `icon-tcg-engage` | 出牌遭遇對決 | Engage Duel | 3×5 戰術矩陣 / 任務列 | 發起雙向出牌遭遇戰，以手牌與雙星盤主動技反制阻礙牌 |
| `icon-tcg-artifact` | 裝備專屬神器 | Equip Artifact | 主堡神器槽 / 圖鑑庫 | 切換武器槽或寶具聖物槽神器，實質解鎖並改寫 App 功能 |
| `icon-tcg-rollback` | 時間沙漏回滾 | Hourglass Rollback | 逾期任務列（神器解鎖） | 裝備 `OM01-002` 後將逾期任務重置為「0 費 5 分鐘微任務」 |
| `icon-star-chart` | 英雄星盤與血誓 | Hero Star Chart & Oath | 頂部工具列 / 中樞膠囊 | 開啟四大神域五大陣營 60 技能三系星盤、主神供養與盟軍旗血誓 |
| `icon-idle-domains` | 四大神域被動建設 | 4 Idle Domains | 主堡中樞神域建設卡 | 收割與升級燈塔、反應爐、方尖碑與千本鳥居被動／離線產出 |

#### C. 智庫、煉金與萬能精靈 AI（`brain` · 11 枚）
| Icon ID | 中文名稱 | 英文名稱 | 出現位置 | 核心作用 |
|---|---|---|---|---|
| `icon-note-compile` | AI 編撰整理 | AI Compile Note | 萬能筆記編撰器 | 自動抓標題、濃縮知識片段並配對 `#OmniTag`（+INT） |
| `icon-spark-capture` | 投入靈感 | Capture Spark | 指揮儀・內核透鏡 | 將閃現想法投入熵減煉金爐 |
| `icon-spark-promote` | 轉為特急件 | Promote to Quest | 煉金爐 / 筆記片段 | 一鍵將靈感或知識片段轉為現實任務 |
| `icon-spark-alchemize` | 煉成知識卡 | Alchemize Card | 煉金爐 / 筆記片段 | 將靈感精煉為永久知識卡並成長 12 元素 |
| `icon-spark-archive` | 熵減歸檔 | Entropy Archive | 煉金爐列 | 溫和封存非急迫靈感並回收原初碎片 |
| `icon-sprite-ask` | 詢問萬能精靈 | Ask OmniGennie | AI 對話 / 分身問答 | 向萬能精靈或第二大腦知識分身發送任意提問 |
| `icon-echo-refresh` | 重抽時空迴聲 | Refresh Echo | 指揮儀・精靈透鏡 | 重新召喚過去封存的知識卡、體悟或記憶琥珀 |
| `icon-ai-strategy` | 精靈最佳策略 | AI Best Strategy | 萬能精靈全盤戰術雷達 | 依全系統 11 模組即時診斷輸出最高效益策略 |
| `icon-ai-next` | 精靈提示下一步 | AI Next Step | 萬能精靈全盤戰術雷達 | 條列優先順序 Top 5 立即執行行動清單 |
| `icon-ai-settlement` | 精靈全盤戰況結算 | AI Settlement Report | 萬能精靈全盤戰術雷達 | 生成等級、素質、雙星盤、雙能量、神域與任務完整結算報告 |
| `icon-ai-card` | 萬能卡牌深度解析 | AI Card Analyzer | 萬能精靈全盤戰術雷達 | 深度解析輸入卡名／卡號或當前配置（環境＋手牌＋神器＋主神） |

#### D. 異界符文與底層內核（`rune` · 7 枚）
| Icon ID | 中文名稱 | 英文名稱 | 出現位置 | 核心作用 |
|---|---|---|---|---|
| `icon-rune-sockets` | 異界符文插槽 | Rune Sockets | 中樞 / 指揮儀 / 寶庫 | 管理 6 個外部 APP 串接插槽，插上即開啟完全集成 |
| `icon-rune-invoke` | 啟動異界集成 | Invoke Integration | 異界符文卡 / 快捷列 | 觸發已插入符文的實際動作（如匯出 `.ics`、同步、啟動指令） |
| `icon-rune-launch` | 開啟異界通道 | Open App Portal | 異界符文卡 | 於新分頁直達外部整合 APP（Gmail、Notion、GitHub 等） |
| `icon-kernel-organize` | 精靈自主巡檢 | Auto-Organize | 指揮儀・內核透鏡 | 執行無中生有 AOT 校驗、自動歸檔與整理 |
| `icon-kernel-lock` | Merkle 真相鎖 | Merkle Truth Lock | 指揮儀・內核透鏡 | 計算全系統狀態 SHA-256 Merkle 指紋並留存封印紀錄 |
| `icon-layout-lock` | 鎖定空間版面 | Lock Layout | 指揮儀・內核透鏡 | 開啟防誤觸保護鎖，鎖定期間隱藏危險刪除按鈕 |
| `icon-wuzi-books` | 十二部無字天書 | 12 Wu-Zi Books | 指揮儀・內核透鏡 | 展開檢視底層「無中生有」三層四相 12 部天書即時運作狀態 |

#### E. 系統、設定與安全（`system` · 11 枚）
| Icon ID | 中文名稱 | 英文名稱 | 出現位置 | 核心作用 |
|---|---|---|---|---|
| `icon-backup-export` | 匯出存檔 | Export Backup | 頂部工具列 | 下載完整 RPG、星盤、筆記與符文 JSON 備份 |
| `icon-backup-import` | 匯入還原 | Import Backup | 頂部工具列 | 還原 JSON 存檔並明確提示成功／格式錯／檔案過大 |
| `icon-sound-on` | 和弦音效已開 | Sound On | 頂部工具列 | 啟用操作共鳴和弦音效，點擊靜音 |
| `icon-sound-off` | 靜音模式 | Muted | 頂部工具列 | 靜音中，點擊恢復共鳴和弦音效 |
| `icon-lang-switch` | 切換語系 | Switch Language | 頂部工具列 | 即時切換繁體中文（`zh-TW`）與英文（`EN`） |
| `icon-workbench` | 同步工作台 | Sync Workbench | 頂部工具列右端 | 切換至底層跨裝置同步與資料遙測控制台 |
| `icon-playmat-view` | 寬景戰場桌墊 | Wide Playmat View | 頂部工具列（桌機） | 一鍵切換標準雙欄與全幅 TCG 戰場桌墊寬景模式 |
| `icon-battle-card` | 新藝術戰報卡 | Weekly Battle Card | 頂部工具列 / 中樞 | 鑄造 `63×88mm` 新藝術拱框每週戰報卡（支援下載 PNG / SVG） |
| `icon-difficulty` | 難易度切換 | Difficulty Mode | 頂部工具列 / 難度膠囊 | 循環切換聖域 0.8×／標準 1.0×／破局遠征 1.35×／創世試煉 1.75× |
| `icon-icon-help` | 說明中心・冒險手冊與白皮書 | Help Center · Manual & Whitepaper | 頂部工具列 / 長按任一圖示 | 開啟三頁籤互動說明中心（48 Icon 說明＋7 步 Onboarding＋白皮書） |
| `icon-delete` | 刪除（危險） | Delete (Danger) | 各卡片危險操作區 | **強制圖示＋文字並列＋二次確認**，不可單獨以純圖示呈現 |

---

## 第二篇：完全冒險手冊與新手 Onboarding 流程

### 2.1 首日 7 步啟航 Onboarding（亦內建於 App「說明中心 → 完全冒險手冊」可勾選追蹤）

1. **Step 01｜晨間燈塔校準＆抽牌**（`icon-tcg-draw`）  
   進入【主堡中樞】，點擊每日燈塔校準並抽取今日 1 張【戰場環境卡】與 3 張【策略手牌】，確定今日增益規則並提升 🍀 `LUK`。
2. **Step 02｜建立現實任務＆檢視自動星盤印記**（`icon-nav-quests`）  
   進入【特急件（3×5 戰術矩陣）】，輸入一件今日待辦事項與描述。系統會即時從內容抓取對應的「任務星盤印記」（`STR / VIT / INT / WIS / LUK`），你也可手動微調後部署至前排 5 格。
3. **Step 03｜啟動雙向出牌遭遇對決**（`icon-tcg-engage`）  
   對前排任務按下「出牌遭遇對決」，查看敵方阻礙牌（護甲／拖延引力／資訊過載）與頂部「✨ 精靈破局提示」，消耗 💎 元素水晶打出策略手牌、消耗 🔷 精靈法力施放荷米斯或盟軍主動技擊破敵牌並簽收領獎！
4. **Step 04｜以真實獨有功能累積主角 EXP**（`icon-focus-play` / `icon-note-compile`）  
   啟動一次番茄遠征（+WIS + 真實 XP + 法力回復）或在【萬能智庫】貼上一篇文章執行 AI 編撰整理（+INT + 自動 `#OmniTag` + 知識片段）。切記：**掛機神域只產碎片，主角 XP 必須透過真實行動取得。**
5. **Step 05｜進入英雄星盤殿堂・主神供養＆血誓同盟**（`icon-star-chart`）  
   打開【英雄星盤】，先用 ✨ 萬能元素碎片供養 `HERO-01 荷米斯` 開啟更高星盤階層，再用 🌠 星盤碎片點亮節點；資源充足後與四位盟軍主神（雅典娜／機甲索爾／量子拉／天照大御神）締結血誓、高舉陣營旗，享受「本命 60 技＋盟軍 60 技」雙星盤疊加！
6. **Step 06｜升級四大神域被動建設＆離線巡航**（`icon-idle-domains`）  
   在主堡中樞的【四大神域建設】收割暫存資源並升級燈塔、反應爐、方尖碑與千本鳥居，讓離線時間也自動產出元素碎片、神域產能、星輝與魂能（最多累積 8 小時）。
7. **Step 07｜插入異界符文＆召喚 360° 萬能精靈雷達**（`icon-rune-sockets` / `icon-ai-strategy`）  
   前往【聖典寶庫 → 異界符文】插入 `Gmail 符文`、`Notion 符文` 等開啟完全集成效果；並在精靈指揮儀點擊 4 枚 AI 圖示鍵（最佳策略／下一步／戰況結算／卡牌解析），或輸入「`解析 雅典娜`」即時查閱連攜攻略。

### 2.2 鍵盤與行動操作手感指南

| 操作 | 快捷鍵 / 手勢 | 效果 |
|---|---|---|
| 全站快速指令 | `⌘K` / `Ctrl+K` | 呼叫 Command Palette，輸入關鍵字秒執行任意系統功能 |
| 主分頁快速切換 | `Alt+1` ～ `Alt+5` | 依序切換 主堡中樞 / 特急件 / 奉獻契約 / 萬能智庫 / 聖典寶庫 |
| 開啟說明中心 | `Alt+I` | 開啟三頁籤互動說明中心（Icon 說明＋冒險手冊＋白皮書） |
| 查詢單一圖示作用 | **長按任一 SVG 圖示 `0.5s`** | 直接開啟說明中心並自動捲動、高亮該圖示的完整作用與位置 |
| 關閉任何彈窗 | `Escape` | 安全關閉目前開啟的星盤、遭遇戰、指令面板或說明中心 |
