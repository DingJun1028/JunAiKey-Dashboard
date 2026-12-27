import type { TcgMasterCard } from './tcgMaster124';

/**
 * 實體已產製的 WebP 原畫映射（frontend/cards/*.webp ＋ frontend/art/*.webp）
 * 其餘卡牌由下方「新藝術 SVG 紋章繪圖引擎」即時生成專屬縮圖與大圖，
 * 後續若有新增 AI 原畫，僅需於此表登記即可無縫覆蓋。
 */
export const OMNI_SPRITE_GUIDE_ART = './cards/omni-sprite-guide.webp';

export const CARD_WEBP_ART_MAP: Readonly<Record<string, string>> = {
  'OMNI-CORE-01': './cards/omni-core-01.webp',
  'DC01-001': './cards/dc01-001.webp',
  'DC01-002': './cards/dc01-002.webp',
  'DC01-003': './cards/dc01-003.webp',
  'DC01-004': './cards/dc01-004.webp',
  'DC01-005': './art/hero-01-hermes.webp',
  'DC01-006': './cards/dc01-006.webp',
  'DC01-007': './cards/dc01-007.webp',
  'DC01-008': './cards/dc01-008.webp',
  'DC01-009': './cards/dc01-009.webp',
  'DC01-011': './cards/dc01-011.webp',
  'DC01-012': './art/hero-02-athena.webp',
  'DC01-013': './cards/dc01-013.webp',
  'DC01-014': './cards/dc01-014.webp',
  'DC01-017': './cards/dc01-017.webp',
  'DC01-023': './cards/dc01-023.webp',
  'DC01-032': './cards/dc01-032.webp',
  'DC01-033': './cards/dc01-033.webp',
  'DC05-003': './cards/dc05-003.webp',
  'DC05-005': './art/hero-02-athena.webp',
  'NS01-003': './art/hero-14-thor.webp',
  'NS01-006': './cards/dc01-001.webp',
  'EG01-001': './art/hero-09-ra.webp',
  'EG01-006': './cards/dc01-003.webp',
  'EG01-015': './cards/eg01-015.webp',
  'TK01-001': './art/hero-15-amaterasu.webp',
  'TK01-007': './cards/dc01-004.webp',
  'TK01-015': './art/hero-15-amaterasu.webp',
  'OM01-001': './art/genie-00.webp',
  'OM01-002': './cards/om01-002.webp',
  'OM01-003': './cards/dc01-001.webp',
  'OM01-007': './art/hero-09-ra.webp',
  'OM01-008': './cards/dc01-011.webp',
};

const THEME_PALETTES: Readonly<
  Record<string, { bg1: string; bg2: string; accent: string; ring: string }>
> = {
  Platinum_Teal: { bg1: '#0a2530', bg2: '#134e5e', accent: '#22d3ee', ring: '#a5f3fc' },
  Silver_Mono: { bg1: '#18181b', bg2: '#3f3f46', accent: '#e4e4e7', ring: '#a1a1aa' },
  Auric_Gold: { bg1: '#2a1f0d', bg2: '#6b4c14', accent: '#facc15', ring: '#fde68a' },
  Urban_Green: { bg1: '#0b2920', bg2: '#166534', accent: '#34d399', ring: '#a7f3d0' },
  Solar_Amber: { bg1: '#2f1505', bg2: '#9a3412', accent: '#fb923c', ring: '#fed7aa' },
  Cobalt_Aegis: { bg1: '#0f172a', bg2: '#1e3a8a', accent: '#60a5fa', ring: '#bfdbfe' },
  Crimson_Valkyrie: { bg1: '#2b0912', bg2: '#881337', accent: '#fb7185', ring: '#fecdd3' },
  Violet_Abyss: { bg1: '#1b0f2e', bg2: '#4c1d95', accent: '#c084fc', ring: '#e9d5ff' },
};

const DEFAULT_PALETTE = { bg1: '#1b1712', bg2: '#4a3a22', accent: '#d4af37', ring: '#f3dfb0' };

function hashCardSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getCardTypeGlyph(cardType: string): string {
  if (cardType.includes('覺醒')) return '✦';
  if (cardType.includes('法術') || cardType.includes('指令')) return '✧';
  if (cardType.includes('陷阱') || cardType.includes('奧秘')) return '◈';
  if (cardType.includes('神器') || cardType.includes('裝備')) return '⚔';
  if (cardType.includes('場地') || cardType.includes('神域')) return '⬡';
  return '❖';
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** 將含前綴卡號（如 courier:DC01-001 / item:DC01-006 / omni:OMNI-CORE-01）正規化為標準卡碼 */
export function normalizeArtworkCardCode(cardId: string): string {
  const idx = cardId.indexOf(':');
  return (idx >= 0 ? cardId.slice(idx + 1) : cardId).trim().toUpperCase();
}

/** 依卡號（支援前綴）取得對應的實體 WebP 真實卡面圖片，保證檔案庫與抽卡皆有真實插畫 */
export function getCatalogCardArtworkUrl(cardId: string): string {
  const code = normalizeArtworkCardCode(cardId);
  return CARD_WEBP_ART_MAP[code] ?? './cards/omni-core-01.webp';
}

/** 檢查該卡牌是否已在玩家收藏庫中擁有 */
export function isCardOwnedInCollection(
  collection: Readonly<Record<string, number>>,
  cardId: string
): boolean {
  return (
    (collection[cardId] ?? 0) > 0 ||
    (collection[`courier:${cardId}`] ?? 0) > 0 ||
    (collection[`item:${cardId}`] ?? 0) > 0
  );
}

/** 判斷是否具備獨立實體 WebP 原畫 */
export function hasDedicatedWebpArt(cardId: string): boolean {
  return Boolean(CARD_WEBP_ART_MAP[normalizeArtworkCardCode(cardId)]);
}

/** 取得卡牌視覺圖繪 URL（優先回傳實體 WebP，否則生成專屬新藝術 SVG 紋章原畫） */
export function getCardArtworkUrl(card: TcgMasterCard): string {
  const realArt = CARD_WEBP_ART_MAP[normalizeArtworkCardCode(card.id)];
  if (realArt) return realArt;

  const palette = THEME_PALETTES[card.themeStyle] ?? DEFAULT_PALETTE;
  const seed = hashCardSeed(card.id);
  const rot = seed % 360;
  const spokes = 6 + (seed % 5) * 2;
  const glyph = getCardTypeGlyph(card.cardType);
  const titleShort = escapeXml(card.name.slice(0, 10));
  const idLabel = escapeXml(card.id);
  const expLabel = escapeXml(`${card.expansion} · ${card.rarity}`);

  let spokeLines = '';
  for (let i = 0; i < spokes; i++) {
    const angle = (360 / spokes) * i + rot;
    spokeLines += `<line x1="160" y1="54" x2="160" y2="186" stroke="${palette.ring}" stroke-opacity="0.24" stroke-width="1" transform="rotate(${angle} 160 120)" />`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240" width="320" height="240">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.bg1}"/>
      <stop offset="100%" stop-color="${palette.bg2}"/>
    </linearGradient>
    <radialGradient id="halo" cx="50%" cy="46%" r="52%">
      <stop offset="0%" stop-color="${palette.accent}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${palette.bg1}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="320" height="240" fill="url(#bg)"/>
  <rect width="320" height="240" fill="url(#halo)"/>
  <path d="M24,226 L24,96 A136,92 0 0,1 296,96 L296,226 Z" fill="none" stroke="${palette.accent}" stroke-opacity="0.45" stroke-width="1.5"/>
  <circle cx="160" cy="116" r="70" fill="none" stroke="${palette.ring}" stroke-opacity="0.32" stroke-width="1.2" stroke-dasharray="4 4"/>
  <circle cx="160" cy="116" r="52" fill="none" stroke="${palette.accent}" stroke-opacity="0.6" stroke-width="1.8"/>
  ${spokeLines}
  <polygon points="160,52 214,116 160,180 106,116" fill="${palette.bg1}" fill-opacity="0.45" stroke="${palette.accent}" stroke-width="1.4"/>
  <text x="160" y="128" text-anchor="middle" font-size="42" fill="${palette.ring}" font-family="serif">${glyph}</text>
  <text x="20" y="26" font-size="11" font-family="monospace" font-weight="bold" fill="${palette.ring}" fill-opacity="0.88">${idLabel}</text>
  <text x="300" y="26" text-anchor="end" font-size="10" font-family="sans-serif" font-weight="bold" fill="${palette.accent}">${expLabel}</text>
  <text x="160" y="214" text-anchor="middle" font-size="14" font-family="serif" font-weight="bold" fill="#fffdf7">${titleShort}</text>
</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const EXPANSION_LORE: Readonly<
  Record<string, { era: string; title: string; archiveSummary: string }>
> = {
  DC01: {
    era: '第一紀元・奧林匹斯快遞網',
    title: '次元特派・光輝總部',
    archiveSummary:
      '記錄奧林匹斯高速信號網建立初期，荷米斯與光輝陣營在情報封鎖與運河哨站之間穿梭的創始戰役。',
  },
  DC02: {
    era: '第二紀元・神域重構協定',
    title: '神域覺醒・智慧壁壘',
    archiveSummary:
      '雅典娜與諸神建立多層防禦矩陣，將古老神話武裝轉譯為可插拔的數位護盾與反制指令。',
  },
  DC03: {
    era: '第三紀元・聖殿機械紀',
    title: '機械聖殿・自律核心',
    archiveSummary:
      '神代鍛造爐與精密齒輪融合，誕生具備自我校準與能量護甲的自動化守衛序列。',
  },
  DC04: {
    era: '第四紀元・深淵潛行期',
    title: '暗影協定・零度真空',
    archiveSummary:
      '在信號歸零的邊界區域，密探與反制部隊以隱匿、繞牆與封緘術展開無聲攻防。',
  },
  DC05: {
    era: '第五紀元・創世迴響',
    title: '雙神共鳴・終焉合流',
    archiveSummary:
      '不同神域的使徒首度跨維度聯手，形成超越單一陣營限制的複合連攜戰術。',
  },
  NS01: {
    era: '北歐神域・極地諸神黃昏',
    title: '雷霆機甲・阿斯嘉防線',
    archiveSummary:
      '以重裝雷霆戰錘與抗寒特派裝備抵禦永冬侵蝕，主打高爆發破甲與前線壓制。',
  },
  EG01: {
    era: '太陽神域・九柱砂海',
    title: '日輪聖殿・永恆天秤',
    archiveSummary:
      '太陽神拉與阿努比斯主導的秩序與真實傷害體系，以平流層軌道光束與因果審判著稱。',
  },
  TK01: {
    era: '高天原・八百萬神樂',
    title: '日輪神樂・和風結界',
    archiveSummary:
      '天照大御神統領的光輝神樂陣線，擅長淨化負面狀態、召喚支援與展開全場增益結界。',
  },
  OM01: {
    era: '萬能心核・元鑰紀元',
    title: '創世元鑰・萬能聖靈',
    archiveSummary:
      'JunAiKey 與 5T 協議的最高結晶，將跨神域法則統一收束於單表真理與即時共鳴之中。',
  },
};

const KEYWORD_GLOSSARY: Readonly<Record<string, string>> = {
  速攻: '進場當回合即可發動攻擊，適合搶佔節奏或收尾補刀。',
  先攻: '戰鬥交換時優先結算傷害，可在不損血的情況下擊破低血量目標。',
  隱匿: '成為攻擊或指向性效果目標的難度提升，適合潛伏等待關鍵回合。',
  繞牆: '可直接越過前排護衛單位打擊核心目標。',
  遠程: '攻擊不觸發近戰反擊，並可配合位移或後排壓制效果。',
  陷阱: '預埋於後場並在敵方滿足特定條件時自動反制觸發。',
  日珥推力: '攻擊後強制位移敵方目標，打亂對手陣型並追加真實傷害。',
};

export interface CardDetailedDossier {
  readonly tacticalGuide: string;
  readonly keywordDetails: readonly { keyword: string; desc: string }[];
  readonly era: string;
  readonly expansionTitle: string;
  readonly archiveCode: string;
  readonly backgroundStory: string;
}

/** 產出每張卡牌的詳細戰術解說與世界觀背景資料 */
export function getCardDetailedDossier(card: TcgMasterCard): CardDetailedDossier {
  const expInfo = EXPANSION_LORE[card.expansion] ?? {
    era: '萬能紀元',
    title: card.expansion,
    archiveSummary: '收錄於 JunAiKey 萬能心核正典檔案庫。',
  };

  const costRole =
    card.manaCost <= 2
      ? '低費啟動核心：適合前期鋪場、過牌或低成本反制節奏。'
      : card.manaCost <= 4
        ? '中堅節奏骨幹：承上啟下的核心戰力，能與低費指令打出連攜。'
        : '高費終結王牌：具備扭轉戰局的決定性效果，建議搭配減費或保護手段登場。';

  const combatNote =
    card.attack !== null && card.health !== null
      ? `面板定位為 ${card.attack} 攻 / ${card.health} 血的「${card.cardType}·${card.subtype}」。`
      : `屬於「${card.cardType}·${card.subtype}」戰術卡牌，不佔隨從格或提供即時干預。`;

  const tacticalGuide = `${costRole}\n${combatNote}\n效果解析：${card.rulesText}`;

  const keywordDetails = card.keywords.map((kw) => ({
    keyword: kw,
    desc: KEYWORD_GLOSSARY[kw] ?? `【${kw}】為本卡專屬戰術詞條，可與同陣營連攜觸發額外收益。`,
  }));

  const backgroundStory =
    `${expInfo.archiveSummary} 本卡隸屬於【${card.faction}】（${card.themeStyle} 視覺脈絡），` +
    `記錄代號 ${card.id}。「${card.flavorText}」`;

  return {
    tacticalGuide,
    keywordDetails,
    era: expInfo.era,
    expansionTitle: expInfo.title,
    archiveCode: `ARCHIVE-${card.id}`,
    backgroundStory,
  };
}
