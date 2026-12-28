import { getCatalogCardArtworkUrl, OMNI_SPRITE_GUIDE_ART } from '../tcgCardArtwork';
import { getComicCardFaction, getPrimaryFactionFrame, type FactionFrameSpec } from '../tcgFactionFrames';

export interface ComicStripPanel {
  readonly panelNumber: 1 | 2 | 3 | 4;
  readonly sceneTitle: string;
  readonly cardCode: string;
  readonly cardLabel: string;
  readonly speaker: string;
  readonly speakerRole: 'gennie' | 'character';
  readonly dialogue: string;
  readonly caption: string;
  readonly sfx: string;
  readonly focusCrop?: 'top' | 'center' | 'bottom';
}

export interface ComicStripPageMeta {
  readonly stage: 1 | 2 | 3 | 4 | 5 | 6;
  readonly pageTitle: string;
  readonly subtitle: string;
  readonly featuredCast: string;
  readonly gennieSummary: string;
  readonly cheatSheet: readonly string[];
  readonly panels: readonly [ComicStripPanel, ComicStripPanel, ComicStripPanel, ComicStripPanel];
}

export const ONBOARDING_FOUR_PANEL_PAGES: Readonly<Record<1 | 2 | 3 | 4 | 5 | 6, ComicStripPageMeta>> = {
  1: {
    stage: 1,
    pageTitle: '第 1 話：萬能精靈甦醒・雙能量與難易度',
    subtitle: '主演：《維度信使》萬能元鑰核心 × 標準特派・荷米斯 × 水星引航員',
    featuredCast: 'OMNI-CORE-01 ＋ DC01-001 荷米斯',
    gennieSummary: '萬能精靈帶你 60 秒看懂 💎元素水晶、🔷精靈法力與四大難易度倍率！',
    cheatSheet: [
      '💎 元素水晶：出策略手牌／召喚萬能卡（在線每 30 秒 2× 回復）',
      '🔷 精靈法力：施放英雄星盤主動技與 Q3 快清',
      '🕊️ 聖域 0.8× 免封緘 vs. 🔥 破局/創世高倍率 XP',
      '☀️ 每日燈塔校準：抽今日戰場環境卡＋啟動 🔥連勝',
    ],
    panels: [
      {
        panelNumber: 1,
        sceneTitle: '母鑰喚醒',
        cardCode: 'OMNI-CORE-01',
        cardLabel: 'OMNI-CORE-01 萬能元鑰核心',
        speaker: '萬能精靈',
        speakerRole: 'gennie',
        dialogue: '歡迎成為維度信使！這枚黃金母鑰會把你的現實待辦轉化為真正的 TCG 冒險！',
        caption: '我們一話只開放一個區塊，走完就全懂！',
        sfx: '✦ 維度連線！',
        focusCrop: 'center',
      },
      {
        panelNumber: 2,
        sceneTitle: '雙能量分工',
        cardCode: 'DC01-001',
        cardLabel: 'DC01-001 標準特派·荷米斯',
        speaker: '荷米斯',
        speakerRole: 'character',
        dialogue: '出策略牌扣 💎元素水晶，讓萬能精靈放大招扣 🔷精靈法力！兩管分開計，在線還會 2× 回滿！',
        caption: '不用省到捨不得用，常上線能量自動補滿。',
        sfx: '💎 雙能滿載',
        focusCrop: 'top',
      },
      {
        panelNumber: 3,
        sceneTitle: '晨光校準',
        cardCode: 'DC01-023',
        cardLabel: 'DC01-023 水星引航員',
        speaker: '水星引航員',
        speakerRole: 'character',
        dialogue: '每天開工先點「☀️ 每日燈塔校準」，立刻翻開今日戰場環境 Buff 並累積 🔥 連續天數！',
        caption: '每日校準同步領取原初碎片與開局手牌。',
        sfx: '☀️ 校準啟動！',
        focusCrop: 'top',
      },
      {
        panelNumber: 4,
        sceneTitle: '難易度任選',
        cardCode: 'DC01-008',
        cardLabel: 'DC01-008 協議覆寫·四維同調',
        speaker: '萬能精靈',
        speakerRole: 'gennie',
        dialogue: '累了切「🕊️聖域 0.8×」手牌免費；想衝刺切「🔥破局/創世」拿高倍率！準備進入第 2 話吧！',
        caption: '第 1 話完 — 已掌握雙能量與難易度！',
        sfx: '🔓 下區開放',
        focusCrop: 'center',
      },
    ],
  },
  2: {
    stage: 2,
    pageTitle: '第 2 話：荷米斯出勤・2×2 艾森豪四象限',
    subtitle: '主演：《維度信使》標準特派・荷米斯 × 零度潛行・白銀荷米斯 × 時空通關令',
    featuredCast: 'DC01-001 / DC01-002 荷米斯 × DC01-009',
    gennieSummary: '用 2×2 四象限把 Q1 攻堅、Q2 藍圖、Q3 快清、Q4 斷捨離切得明明白白！',
    cheatSheet: [
      '🔥 Q1 重要緊急：1.2× XP ＋ +3 🌠星盤碎片',
      '✦ Q2 重要不緊急：配番茄專注額外領 +15 ✨元素碎片',
      '⚡ Q3 緊急不重要：花 1🔷法力快速壓縮清理',
      '🍃 Q4 不緊急不重要：一鍵斷捨離倒賺 +10 ✨元素碎片',
    ],
    panels: [
      {
        panelNumber: 1,
        sceneTitle: '四象限展開',
        cardCode: 'DC01-001',
        cardLabel: 'DC01-001 標準特派·荷米斯',
        speaker: '荷米斯',
        speakerRole: 'character',
        dialogue: '別把二十件事全擠成一條清單！放進 2×2 艾森豪四象限，先打左上角 🔥Q1 最賺！',
        caption: 'Q1 攻堅享 1.2× XP 與星盤碎片加成。',
        sfx: '🎯 陣列部署！',
        focusCrop: 'top',
      },
      {
        panelNumber: 2,
        sceneTitle: 'Q2 長期藍圖',
        cardCode: 'DC01-003',
        cardLabel: 'DC01-003 耀金神官·使徒荷米斯',
        speaker: '耀金神官',
        speakerRole: 'character',
        dialogue: '重要但不緊急的成長計畫放 ✦Q2，搭配番茄專注鐘，額外收穫 +15 ✨元素碎片！',
        caption: '把複利型任務從緊急雜事中保護出來。',
        sfx: '✨ 複利共鳴',
        focusCrop: 'top',
      },
      {
        panelNumber: 3,
        sceneTitle: 'Q3/Q4 精準減壓',
        cardCode: 'DC01-002',
        cardLabel: 'DC01-002 零度潛行·白銀荷米斯',
        speaker: '白銀荷米斯',
        speakerRole: 'character',
        dialogue: '雜事放 ⚡Q3 用法力快清；根本不該做的放 🍃Q4 按「斷捨離」，刪除還倒賺 +10 碎片！',
        caption: '學會捨棄無效瑣事本身就是一種勝利。',
        sfx: '🍃 斷捨離 +10',
        focusCrop: 'top',
      },
      {
        panelNumber: 4,
        sceneTitle: '蓋章送達',
        cardCode: 'DC01-009',
        cardLabel: 'DC01-009 時空通關令：特急件',
        speaker: '萬能精靈',
        speakerRole: 'gennie',
        dialogue: '快在四象限部署你的第 1 件 Q1 特急件！下一話由雅典娜教你用策略手牌正面破局！',
        caption: '第 2 話完 — 四象限戰術板已上手！',
        sfx: '📜 特急派送！',
        focusCrop: 'center',
      },
    ],
  },
  3: {
    stage: 3,
    pageTitle: '第 3 話：雅典娜防線・遭遇戰破局與奉獻契約',
    subtitle: '主演：《維度信使》智略神盾・雅典娜 × 埃癸斯神盾 × 永恆聖火提燈',
    featuredCast: 'DC01-011 雅典娜 × DC01-013 × DC05-003',
    gennieSummary: '拖延卡關別硬撐！點「⚔️ 迎戰」打出策略手牌破敵，並用契約與封緘免疫守住節奏！',
    cheatSheet: [
      '⚔️ 遭遇戰迎戰：打出策略牌清敵享 +20% 完美破局＋返還能量',
      '🗡️ 純銀手杖 / ⏳ 時間沙漏：一鍵破除拖延封緘，縮成 5 分鐘微版',
      '⚿ 奉獻契約：兌現獲 ✦星輝；從冥河重啟完成獲 ◈魂能',
      '🏮 永恆聖火提燈：習慣偶爾中斷 1 天不歸零保護',
    ],
    panels: [
      {
        panelNumber: 1,
        sceneTitle: '迎戰拖延敵牌',
        cardCode: 'DC01-011',
        cardLabel: 'DC01-011 智略神盾·雅典娜',
        speaker: '雅典娜',
        speakerRole: 'character',
        dialogue: '明知該做卻拖延？點任務上的「⚔️ 迎戰」，把心理阻力變成敵牌，出牌一舉擊碎！',
        caption: '打出策略手牌清光敵牌可享完美破局 +20% XP。',
        sfx: '⚔️ 遭遇戰開打！',
        focusCrop: 'top',
      },
      {
        panelNumber: 2,
        sceneTitle: '神盾與破緘',
        cardCode: 'DC01-013',
        cardLabel: 'DC01-013 埃癸斯全息神盾',
        speaker: '雅典娜',
        speakerRole: 'character',
        dialogue: '裝備埃癸斯神盾可在專注時隔絕雜訊；延期滿 2 次後第 3 次更自動觸發「封緘免疫」絕不死鎖！',
        caption: '反對罪惡感扣分，專注幫你重啟動能。',
        sfx: '🛡️ 免疫守護',
        focusCrop: 'center',
      },
      {
        panelNumber: 3,
        sceneTitle: '時間逆轉微任務',
        cardCode: 'OM01-002',
        cardLabel: 'OM01-002 時間沙漏：熵增逆轉儀',
        speaker: '萬能精靈',
        speakerRole: 'gennie',
        dialogue: '任務太龐大？打出【協議覆寫】或時間沙漏，瞬間降維成 5~15 分鐘微任務，動起來就贏！',
        caption: '純銀手杖 (DC01-007) 也能一鍵解除封緘。',
        sfx: '⏳ 熵增逆轉！',
        focusCrop: 'center',
      },
      {
        panelNumber: 4,
        sceneTitle: '不滅奉獻契約',
        cardCode: 'DC05-003',
        cardLabel: 'DC05-003 永恆聖火提燈',
        speaker: '萬能精靈',
        speakerRole: 'gennie',
        dialogue: '立下奉獻契約兌現拿 ✦星輝；就算失手進冥河，重啟完成反而拿 ◈魂能！下一話點亮雙星盤！',
        caption: '第 3 話完 — 破局遭遇戰與契約通關！',
        sfx: '🔥 聖火長明',
        focusCrop: 'center',
      },
    ],
  },
  4: {
    stage: 4,
    pageTitle: '第 4 話：五大素質、三碎片與 300 節點雙星盤',
    subtitle: '主演：《維度信使》機甲索爾 × 輝耀狙擊・阿波羅 × 光芒刻印金屬板',
    featuredCast: 'HERO-14 機甲索爾 × DC01-017 阿波羅',
    gennieSummary: '看懂 STR/VIT/INT/WIS/LUK 自動成長、三種碎片分工，以及本命＋血誓雙星盤疊加！',
    cheatSheet: [
      '⚔️STR 攻堅 · 🛡️VIT 運動習慣 · 🧠INT 學習 · 🔮WIS 復盤 · 🍀LUK 探索',
      '✨ 元素碎片＝供養主神＆血誓同盟',
      '🌠 星盤碎片＝點亮 60 技三系英雄星盤節點',
      '✦ 星輝／原初碎片＝抽卡、建築升級與兌換功能神器',
    ],
    panels: [
      {
        panelNumber: 1,
        sceneTitle: '五大屬性印記',
        cardCode: 'NS01-003',
        cardLabel: 'HERO-14 機甲索爾 (瓦爾哈拉)',
        speaker: '機甲索爾',
        speakerRole: 'character',
        dialogue: '每次完成任務都會自動抓取屬性印記！攻堅升 STR、運動升 VIT、學習升 INT、復盤升 WIS！',
        caption: '真實生活做什麼，角色就對應成長什麼素質。',
        sfx: '⚡ 雷霆鍛體！',
        focusCrop: 'top',
      },
      {
        panelNumber: 2,
        sceneTitle: '三碎片明確分工',
        cardCode: 'DC01-017',
        cardLabel: 'DC01-017 輝耀狙擊·阿波羅',
        speaker: '阿波羅',
        speakerRole: 'character',
        dialogue: '別搞混三種碎片！✨元素碎片供養主神、🌠星盤碎片點技能樹、✦星輝碎片拿來抽卡與換神器！',
        caption: '資源分工清楚，絕不互相排擠。',
        sfx: '🎯 精準校準',
        focusCrop: 'top',
      },
      {
        panelNumber: 3,
        sceneTitle: '雙星盤血誓疊加',
        cardCode: 'DC01-032',
        cardLabel: 'DC01-032 光芒刻印金屬板',
        speaker: '萬能精靈',
        speakerRole: 'gennie',
        dialogue: '荷米斯本命星盤常駐，高舉雅典娜／索爾／量子拉／天照任一盟軍旗，兩套星盤能力同時生效！',
        caption: '300 節點五大星盤自由構築你的專屬流派。',
        sfx: '🌌 雙盤共振！',
        focusCrop: 'center',
      },
      {
        panelNumber: 4,
        sceneTitle: '星盤點亮啟動',
        cardCode: 'DC01-008',
        cardLabel: '點擊頂部 🌌 英雄星盤點亮節點',
        speaker: '萬能精靈',
        speakerRole: 'gennie',
        dialogue: '快點右上角「🌌 英雄星盤」點亮第 1 個節點吧！接著量子拉將帶我們巡航四大神域與第二大腦！',
        caption: '第 4 話完 — 五大素質與雙星盤全解！',
        sfx: '🌠 節點點亮！',
        focusCrop: 'center',
      },
    ],
  },
  5: {
    stage: 5,
    pageTitle: '第 5 話：量子拉巡航・四大神域與萬能智庫',
    subtitle: '主演：《維度信使》量子拉 × 調查員荷米斯 × 機械貓頭鷹 × 星軌羅盤',
    featuredCast: 'HERO-09 量子拉 × DC01-004 × DC01-014',
    gennieSummary: '四大神域離線 8 小時自動產出資源；OmniNote 與機械貓頭鷹把靈感煉成第二大腦！',
    cheatSheet: [
      '🏛️ 四大神域：奧林匹斯(✨) / 瓦爾哈拉(⚡產能) / 星辰古國(✦) / 高天原(◈)',
      '🧠 OmniNote：AI 編撰器＋#OmniTag＋知識分身檢索＋一鍵轉任務',
      '📜 主堡日誌：每日復盤封存記憶琥珀並回復 🔷法力',
      '🔥 熵減煉金爐：12 大元素滿 3 枚即合成知識晶核卡',
    ],
    panels: [
      {
        panelNumber: 1,
        sceneTitle: '太陽船離線巡航',
        cardCode: 'EG01-001',
        cardLabel: 'HERO-09 量子拉 (赫利奧波利斯)',
        speaker: '量子拉',
        speakerRole: 'character',
        dialogue: '即使你離線睡覺，四大神域建築仍持續巡航（最長 8 小時），自動累積元素碎片、產能與星輝！',
        caption: '用產能升級神域越產越快，主角 XP 仍靠真實行動成長。',
        sfx: '☀️ 離線豐收！',
        focusCrop: 'top',
      },
      {
        panelNumber: 2,
        sceneTitle: '運河靈感捕捉',
        cardCode: 'DC01-004',
        cardLabel: 'DC01-004 便服巡行·調查員荷米斯',
        speaker: '調查員荷米斯',
        speakerRole: 'character',
        dialogue: '靈光一閃馬上丟進 OmniNote 或熵減煉金爐！系統自動提煉片段與 #OmniTag，零流失歸檔！',
        caption: '筆記重點還可一鍵轉成待辦特急件或知識卡。',
        sfx: '💡 靈感入庫',
        focusCrop: 'top',
      },
      {
        panelNumber: 3,
        sceneTitle: '機械梟智庫掃描',
        cardCode: 'DC01-014',
        cardLabel: 'DC01-014 機械貓頭鷹：戰術掃描',
        speaker: '機械貓頭鷹',
        speakerRole: 'character',
        dialogue: '咕——已索引全部筆記與日誌！隨時向你的萬能知識分身提問，舊智慧立刻化為當下戰力！',
        caption: '主堡日誌每日復盤還能即時回復 🔷精靈法力。',
        sfx: '🔍 智庫共鳴！',
        focusCrop: 'center',
      },
      {
        panelNumber: 4,
        sceneTitle: '星軌羅盤導航',
        cardCode: 'EG01-015',
        cardLabel: 'EG01-015 星軌校準羅盤：三重協議',
        speaker: '萬能精靈',
        speakerRole: 'gennie',
        dialogue: '只剩最後第 6 話囉！走完終章不只全站大解放，還免費送你「3 連抽真實插畫卡包」大禮！',
        caption: '第 5 話完 — 被動神域與第二大腦啟用！',
        sfx: '🎁 終章倒數！',
        focusCrop: 'center',
      },
    ],
  },
  6: {
    stage: 6,
    pageTitle: '第 6 話・終章：天照神域・異界符文與免費三連抽',
    subtitle: '主演：《維度信使》天照大御神 × 機密公事包 × 加密導航終端 × 萬能精靈',
    featuredCast: 'HERO-15 天照 × DC01-006 × OMNI-CORE-01',
    gennieSummary: '串接異界符文、Supabase 雲端與 JunAiKey 工作台——畢業立刻免費 3 連抽實圖卡牌！',
    cheatSheet: [
      '🔮 異界符文：串接 Gmail / Calendar / Notion / GitHub / Drive 觸發共鳴',
      '⚔️ 神器武裝：裝備卡牌直接改寫 App 系統功能（如晨間雷達、防打斷盾）',
      '☁️ Supabase 免費雲端 ＋ ⚙ JunAiKey 個人工作台雙邊即時互通',
      '🎁 畢業賀禮：免費 3 連抽實圖卡包（保底 SSR/UR/SEC）＋50 XP＋30 碎片！',
    ],
    panels: [
      {
        panelNumber: 1,
        sceneTitle: '八咫鏡全維照耀',
        cardCode: 'TK01-001',
        cardLabel: 'HERO-15 天照大御神 (高天原)',
        speaker: '天照大御神',
        speakerRole: 'character',
        dialogue: '插入 Gmail、日曆、Notion、GitHub 異界符文，把你的日常工具鏈與主堡連成一體！',
        caption: '插槽越多共鳴越高，全數可離線或連 Supabase 同步。',
        sfx: '🔮 符文共鳴！',
        focusCrop: 'top',
      },
      {
        panelNumber: 2,
        sceneTitle: '神器改寫系統',
        cardCode: 'DC01-006',
        cardLabel: 'DC01-006 機密公事包：原初協議',
        speaker: '萬能精靈',
        speakerRole: 'gennie',
        dialogue: '每張專屬神器裝上武器／寶具槽後都會長出真實軟體功能，124 正典圖鑑現在全數開放！',
        caption: '搭配加密導航終端 (DC01-033) 開啟晨間雷達。',
        sfx: '⚔️ 武裝覺醒',
        focusCrop: 'center',
      },
      {
        panelNumber: 3,
        sceneTitle: '雙工作台切換',
        cardCode: 'DC01-033',
        cardLabel: 'DC01-033 萬用加密導航終端',
        speaker: '萬能精靈',
        speakerRole: 'gennie',
        dialogue: '點右上角可隨時在「RPG 主堡」與「JunAiKey 個人工作台」之間無縫切換，資料完全共用！',
        caption: '向右滑下一話、向左滑上一話，6 話漫畫皆可下載收藏！',
        sfx: '⚙️ 雙模互通',
        focusCrop: 'center',
      },
      {
        panelNumber: 4,
        sceneTitle: '啟程免費三連抽！',
        cardCode: 'OMNI-CORE-01',
        cardLabel: '🎁 新手畢業禮：免費 3 連抽實圖卡包',
        speaker: '萬能精靈',
        speakerRole: 'gennie',
        dialogue: '恭喜全 6 話畢業！現在立刻點擊領取「免費 3 連抽實圖卡包」，親手翻開你的命運三卡！',
        caption: '全 6 話完結 — 祝你成為傳說級維度信使！',
        sfx: '🎉 三連抽啟動！',
        focusCrop: 'center',
      },
    ],
  },
};

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapCjkText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let line = '';
  for (const ch of chars) {
    if (ch === '\n') {
      lines.push(line);
      line = '';
      continue;
    }
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line.length > 0) {
    lines.push(line);
  }
  return lines.length > 0 ? lines : [''];
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  focusCrop: 'top' | 'center' | 'bottom' = 'center'
) {
  const srcRatio = img.width / img.height;
  const dstRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (srcRatio > dstRatio) {
    sw = img.height * dstRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / dstRatio;
    if (focusCrop === 'top') {
      sy = Math.min(img.height - sh, img.height * 0.06);
    } else if (focusCrop === 'bottom') {
      sy = Math.max(0, img.height - sh - img.height * 0.04);
    } else {
      sy = (img.height - sh) / 2;
    }
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

/**
 * 將指定章節之一頁式四格漫畫以高解析度 (寬 1080px，高度依內文自動延展不截斷) 繪製到 Canvas 並匯出為 PNG
 * - 插畫與對話框分離排版，不遮擋角色臉部
 * - 標題、副標、對話、旁白與速查重點皆完整自動換行，絕不省略或壓縮文字
 */
export async function exportOnboardingComicPagePng(meta: ComicStripPageMeta): Promise<void> {
  const W = 1080;
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = W;
  measureCanvas.height = 100;
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) throw new Error('Canvas context unavailable');

  const padX = 50;
  const headerTop = 46;
  const headerTextX = 176;
  const headerTextW = W - padX - headerTextX - 24;

  mctx.font = 'bold 20px "Noto Sans TC", sans-serif';
  const eyebrowLines = wrapCjkText(
    mctx,
    `《萬能卡牌・維度信使》一頁式四格漫畫攻略 · CHAPTER 0${meta.stage} / 06`,
    headerTextW
  );
  mctx.font = 'bold 34px "Noto Serif TC", Georgia, serif';
  const titleLines = wrapCjkText(mctx, meta.pageTitle, headerTextW);
  mctx.font = '600 19px "Noto Sans TC", sans-serif';
  const subtitleLines = wrapCjkText(mctx, `嚮導：萬能精靈 ｜ ${meta.subtitle}`, headerTextW);

  const headerContentH =
    26 + eyebrowLines.length * 26 + 8 + titleLines.length * 42 + 8 + subtitleLines.length * 26 + 22;
  const headerH = Math.max(138, headerContentH);

  // 量測每格漫畫的文字高度（插畫固定 340px，對白與旁白置於插畫下方不遮擋不截斷）
  const gap = 22;
  const panelW = (W - padX * 2 - gap) / 2;
  const artH = 340;
  const bubblePadX = 16;
  const bubbleW = panelW - bubblePadX * 2;
  const dialogueLineH = 28;
  const captionLineH = 25;

  const panelMetrics = meta.panels.map((panel) => {
    mctx.font = '600 19px "Noto Sans TC", sans-serif';
    const dialogueLines = wrapCjkText(mctx, panel.dialogue, bubbleW - 30);
    const bubbleH = Math.max(92, 40 + dialogueLines.length * dialogueLineH + 16);

    mctx.font = 'bold 17px "Noto Sans TC", sans-serif';
    const captionLines = wrapCjkText(mctx, `▸ ${panel.caption}`, panelW - 28);
    const captionH = Math.max(48, 16 + captionLines.length * captionLineH + 12);

    const dialogueZoneH = bubbleH + 34; // 含上方說話者標籤與上下留白
    return {
      panel,
      dialogueLines,
      bubbleH,
      dialogueZoneH,
      captionLines,
      captionH,
      totalH: artH + dialogueZoneH + captionH,
    };
  });

  const row0H = Math.max(panelMetrics[0]!.totalH, panelMetrics[1]!.totalH);
  const row1H = Math.max(panelMetrics[2]!.totalH, panelMetrics[3]!.totalH);
  const gridTop = headerTop + headerH + 22;

  // 量測底部速查表高度（雙欄自動換行，全數列出不截斷）
  const footerTop = gridTop + row0H + gap + row1H + gap + 2;
  const cheatColGap = 28;
  const cheatColW = (W - padX * 2 - 48 - cheatColGap) / 2;
  const cheatLineH = 27;

  mctx.font = '600 18px "Noto Sans TC", sans-serif';
  const cheatRows: { left: string[]; right: string[]; rowH: number }[] = [];
  for (let i = 0; i < meta.cheatSheet.length; i += 2) {
    const leftText = meta.cheatSheet[i];
    const rightText = meta.cheatSheet[i + 1];
    const left = leftText ? wrapCjkText(mctx, `• ${leftText}`, cheatColW) : [];
    const right = rightText ? wrapCjkText(mctx, `• ${rightText}`, cheatColW) : [];
    const maxLen = Math.max(left.length, right.length, 1);
    cheatRows.push({ left, right, rowH: maxLen * cheatLineH + 14 });
  }
  const cheatBodyH = cheatRows.reduce((sum, r) => sum + r.rowH, 0);
  const footerH = 56 + cheatBodyH + 42;
  const H = footerTop + footerH + 44;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  const [gennieImg, ...panelImgs] = await Promise.all([
    loadImageElement(OMNI_SPRITE_GUIDE_ART),
    ...meta.panels.map((p) => loadImageElement(getCatalogCardArtworkUrl(p.cardCode))),
  ]);

  // 1. 新藝術羊皮紙漸層背景與雙層金邊
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#fbf6ea');
  bgGrad.addColorStop(0.5, '#f3e8cf');
  bgGrad.addColorStop(1, '#e8d7b2');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#8f6b28';
  ctx.lineWidth = 6;
  drawRoundedRect(ctx, 20, 20, W - 40, H - 40, 28);
  ctx.stroke();

  ctx.strokeStyle = '#c9a14a';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 32, 32, W - 64, H - 64, 22);
  ctx.stroke();

  // 2. 頂部標題橫幅（含萬能精靈嚮導頭像）
  const headerGrad = ctx.createLinearGradient(padX, headerTop, W - padX, headerTop + headerH);
  headerGrad.addColorStop(0, '#1e1914');
  headerGrad.addColorStop(1, '#2c251d');
  ctx.fillStyle = headerGrad;
  drawRoundedRect(ctx, padX, headerTop, W - padX * 2, headerH, 18);
  ctx.fill();
  ctx.strokeStyle = '#c9a14a';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const avatarCy = headerTop + headerH / 2;
  if (gennieImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(114, avatarCy, 42, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    drawCoverImage(ctx, gennieImg, 72, avatarCy - 42, 84, 84, 'center');
    ctx.restore();
    ctx.strokeStyle = '#00d2f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(114, avatarCy, 42, 0, Math.PI * 2);
    ctx.stroke();
  }

  let hy = headerTop + 34;
  ctx.fillStyle = '#00d2f0';
  ctx.font = 'bold 20px "Noto Sans TC", sans-serif';
  eyebrowLines.forEach((ln) => {
    ctx.fillText(ln, headerTextX, hy);
    hy += 26;
  });
  hy += 8;
  ctx.fillStyle = '#f8f0dc';
  ctx.font = 'bold 34px "Noto Serif TC", Georgia, serif';
  titleLines.forEach((ln) => {
    ctx.fillText(ln, headerTextX, hy);
    hy += 42;
  });
  hy += 2;
  ctx.fillStyle = '#ebd49a';
  ctx.font = '600 19px "Noto Sans TC", sans-serif';
  subtitleLines.forEach((ln) => {
    ctx.fillText(ln, headerTextX, hy);
    hy += 26;
  });

  // 3. 四格漫畫主體（2×2 齊高對齊，插畫 / 對白 / 旁白完整分層不截斷）
  panelMetrics.forEach((metric, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const rowH = row === 0 ? row0H : row1H;
    const px = padX + col * (panelW + gap);
    const py = gridTop + (row === 0 ? 0 : row0H + gap);
    const img = panelImgs[idx] ?? null;
    const { panel, dialogueLines, captionLines, captionH } = metric;

    ctx.save();
    drawRoundedRect(ctx, px, py, panelW, rowH, 16);
    ctx.clip();

    // 上方純插畫區
    if (img) {
      drawCoverImage(ctx, img, px, py, panelW, artH, panel.focusCrop ?? 'center');
    } else {
      ctx.fillStyle = '#241f1a';
      ctx.fillRect(px, py, panelW, artH);
    }

    const topShade = ctx.createLinearGradient(px, py, px, py + 76);
    topShade.addColorStop(0, 'rgba(15, 12, 9, 0.72)');
    topShade.addColorStop(1, 'rgba(15, 12, 9, 0)');
    ctx.fillStyle = topShade;
    ctx.fillRect(px, py, panelW, 76);

    const artBotShade = ctx.createLinearGradient(px, py + artH - 58, px, py + artH);
    artBotShade.addColorStop(0, 'rgba(15, 12, 9, 0)');
    artBotShade.addColorStop(1, 'rgba(26, 21, 16, 0.92)');
    ctx.fillStyle = artBotShade;
    ctx.fillRect(px, py + artH - 58, panelW, 58);

    // 格號標籤 & SFX 貼紙
    ctx.font = 'bold 17px "Noto Sans TC", sans-serif';
    const badgeLabel = `0${panel.panelNumber} · ${panel.sceneTitle}`;
    const badgeW = Math.min(panelW - 160, ctx.measureText(badgeLabel).width + 26);
    ctx.fillStyle = '#c9a14a';
    drawRoundedRect(ctx, px + 14, py + 14, badgeW, 34, 99);
    ctx.fill();
    ctx.fillStyle = '#1b1610';
    ctx.fillText(badgeLabel, px + 27, py + 37);

    const sfxW = Math.min(200, ctx.measureText(panel.sfx).width + 26);
    ctx.fillStyle = 'rgba(0, 168, 198, 0.94)';
    drawRoundedRect(ctx, px + panelW - sfxW - 14, py + 14, sfxW, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(panel.sfx, px + panelW - sfxW - 2, py + 37);

    // 卡牌出處標籤放在插畫底緣（含 V3 正典四重編碼陣營徽記）
    const panelFaction = getPrimaryFactionFrame(getComicCardFaction(panel.cardCode));
    drawFactionBadgeOnCanvas(ctx, px + 14, py + artH - 33, 24, panelFaction);
    ctx.fillStyle = 'rgba(255, 253, 247, 0.96)';
    ctx.font = '600 15px "Noto Sans TC", sans-serif';
    ctx.fillText(panel.cardLabel, px + 46, py + artH - 15);

    // 中段對話區（自動撐滿同列高度，對白完整不壓圖）
    const dialogueZoneY = py + artH;
    const dialogueZoneH = rowH - artH - captionH;
    ctx.fillStyle = '#1f1914';
    ctx.fillRect(px, dialogueZoneY, panelW, dialogueZoneH);

    const bubbleX = px + bubblePadX;
    const bubbleY = dialogueZoneY + 22;
    const bubbleH = dialogueZoneH - 34;
    ctx.fillStyle =
      panel.speakerRole === 'gennie' ? '#ecfeff' : '#fffdf6';
    drawRoundedRect(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 16);
    ctx.fill();
    ctx.strokeStyle = panel.speakerRole === 'gennie' ? '#008ca5' : '#c9a14a';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 說話者膠囊
    ctx.font = 'bold 16px "Noto Sans TC", sans-serif';
    const spLabel =
      panel.speakerRole === 'gennie' ? `✨ ${panel.speaker}（嚮導）` : `✦ ${panel.speaker}`;
    const spW = Math.min(bubbleW - 24, ctx.measureText(spLabel).width + 24);
    ctx.fillStyle = panel.speakerRole === 'gennie' ? '#006f85' : '#2a241c';
    drawRoundedRect(ctx, bubbleX + 12, bubbleY - 15, spW, 30, 99);
    ctx.fill();
    ctx.fillStyle = '#fffdf7';
    ctx.fillText(spLabel, bubbleX + 24, bubbleY + 6);

    // 完整對白（不截斷）
    ctx.fillStyle = '#241e17';
    ctx.font = '600 19px "Noto Sans TC", sans-serif';
    dialogueLines.forEach((ln, li) => {
      ctx.fillText(ln, bubbleX + 15, bubbleY + 42 + li * dialogueLineH);
    });

    // 底部旁白條（完整換行不截斷）
    const captionY = py + rowH - captionH;
    ctx.fillStyle = '#2a2219';
    ctx.fillRect(px, captionY, panelW, captionH);
    ctx.fillStyle = '#c9a14a';
    ctx.fillRect(px, captionY, panelW, 1.5);
    ctx.fillStyle = '#ebd49a';
    ctx.font = 'bold 17px "Noto Sans TC", sans-serif';
    captionLines.forEach((ln, li) => {
      ctx.fillText(ln, px + 14, captionY + 29 + li * captionLineH);
    });

    ctx.restore();

    ctx.strokeStyle = '#2a241c';
    ctx.lineWidth = 3.5;
    drawRoundedRect(ctx, px, py, panelW, rowH, 16);
    ctx.stroke();
  });

  // 4. 底部萬能精靈・本章參數速查表（完整換行不壓縮）
  ctx.fillStyle = 'rgba(255, 253, 247, 0.96)';
  drawRoundedRect(ctx, padX, footerTop, W - padX * 2, footerH, 16);
  ctx.fill();
  ctx.strokeStyle = '#8f6b28';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#006f85';
  ctx.font = 'bold 22px "Noto Sans TC", sans-serif';
  ctx.fillText(`✨ 萬能精靈・第 ${meta.stage} 話參數與功能速查重點`, padX + 24, footerTop + 38);

  ctx.fillStyle = '#2a241c';
  ctx.font = '600 18px "Noto Sans TC", sans-serif';
  let cy = footerTop + 72;
  cheatRows.forEach((row) => {
    row.left.forEach((ln, li) => {
      ctx.fillText(ln, padX + 24, cy + li * cheatLineH);
    });
    row.right.forEach((ln, li) => {
      ctx.fillText(ln, padX + 24 + cheatColW + cheatColGap, cy + li * cheatLineH);
    });
    cy += row.rowH;
  });

  ctx.fillStyle = '#6e604b';
  ctx.font = '600 15px "Noto Sans TC", sans-serif';
  ctx.fillText(
    '《萬能元鑰・始源》OmniCitadel × 《萬能卡牌・維度信使》官方新手漫畫攻略頁',
    padX + 24,
    footerTop + footerH - 18
  );

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG export failed');

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `DimensionCourier-Ch0${meta.stage}-一頁漫畫攻略.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** 在匯出 PNG 的 Canvas 上繪製 V3 正典四重編碼陣營徽記（框形＋主色＋#F7F0DC 底＋徽記字） */
function drawFactionBadgeOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  spec: FactionFrameSpec
): void {
  const cx = x + size / 2;
  const cy = y + size / 2;
  const r = size / 2 - 1;

  ctx.save();
  ctx.beginPath();
  if (spec.shape === 'circle') {
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
  } else if (spec.shape === 'diamond') {
    ctx.moveTo(cx, y + 1);
    ctx.lineTo(x + size - 1, cy);
    ctx.lineTo(cx, y + size - 1);
    ctx.lineTo(x + 1, cy);
    ctx.closePath();
  } else if (spec.shape === 'hex') {
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      const hx = cx + r * Math.cos(angle);
      const hy = cy + r * Math.sin(angle);
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
  } else if (spec.shape === 'arch') {
    ctx.moveTo(x + 2, y + size - 2);
    ctx.lineTo(x + 2, cy);
    ctx.arc(cx, cy, r - 1, Math.PI, 0, false);
    ctx.lineTo(x + size - 2, y + size - 2);
    ctx.closePath();
  } else if (spec.shape === 'shield') {
    ctx.moveTo(x + 2, y + 2);
    ctx.lineTo(x + size - 2, y + 2);
    ctx.lineTo(x + size - 2, cy + 1);
    ctx.quadraticCurveTo(x + size - 2, y + size - 2, cx, y + size - 1);
    ctx.quadraticCurveTo(x + 2, y + size - 2, x + 2, cy + 1);
    ctx.closePath();
  } else {
    ctx.rect(x + 2, y + 2, size - 4, size - 4);
  }

  ctx.fillStyle = '#F7F0DC';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = spec.color;
  ctx.stroke();

  ctx.fillStyle = '#1F1A14';
  ctx.font = `bold ${Math.round(size * 0.54)}px "Noto Serif TC", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.glyph, cx, cy + 0.5);
  ctx.restore();
}
