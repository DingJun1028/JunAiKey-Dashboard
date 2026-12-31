/**
 * 《萬能卡牌 OmniCard_TCG》44 組正典陣營框四重無障礙編碼系統
 * 來源：OmniCard_TCG 遊戲攻略設定集白皮書（2026-12-23，規則 v2.2.0，main b26f4f4）
 * 四重編碼：主色 hex ＋ 徽記框形（6 種）＋ 紋樣（6 種）＋ 徽記字
 * 統一副色：象牙 #F5ECD7（漸層中段）／ 徽記底 #F7F0DC
 */

export type FactionBadgeShape = 'arch' | 'diamond' | 'circle' | 'shield' | 'hex' | 'square';
export type FactionPattern = 'radiant' | 'diagonal' | 'dots' | 'waves' | 'grid' | 'diamond-grid';

export interface FactionFrameSpec {
  key: string;
  en: string;
  color: string;
  shape: FactionBadgeShape;
  pattern: FactionPattern;
  glyph: string;
}

export const FACTION_FRAME_IVORY = '#F5ECD7';
export const FACTION_BADGE_BG = '#F7F0DC';

/** 全部已建檔 44 組陣營框（含 16 英雄專屬補充陣營） */
export const FACTION_FRAMES_44: Record<string, FactionFrameSpec> = {
  光輝: { key: '光輝', en: 'RADIANCE', color: '#c9a227', shape: 'arch', pattern: 'radiant', glyph: '光' },
  秩序: { key: '秩序', en: 'ORDER', color: '#1e3a8a', shape: 'square', pattern: 'grid', glyph: '序' },
  日光: { key: '日光', en: 'SUNLIGHT', color: '#f59e0b', shape: 'circle', pattern: 'radiant', glyph: '日' },
  冥界: { key: '冥界', en: 'UNDERWORLD', color: '#4c1d95', shape: 'arch', pattern: 'waves', glyph: '冥' },
  戰火: { key: '戰火', en: 'WARFLAME', color: '#b91c1c', shape: 'diamond', pattern: 'diagonal', glyph: '戰' },
  海域: { key: '海域', en: 'SEAS', color: '#0369a1', shape: 'circle', pattern: 'waves', glyph: '海' },
  天穹: { key: '天穹', en: 'FIRMAMENT', color: '#334155', shape: 'hex', pattern: 'dots', glyph: '穹' },
  聖火: { key: '聖火', en: 'SACRED FLAME', color: '#ea580c', shape: 'arch', pattern: 'radiant', glyph: '火' },
  聖域: { key: '聖域', en: 'SANCTUARY', color: '#a16207', shape: 'square', pattern: 'grid', glyph: '聖' },
  太陽船: { key: '太陽船', en: 'SOLAR BARQUE', color: '#b45309', shape: 'diamond', pattern: 'diagonal', glyph: '陽' },
  天空: { key: '天空', en: 'SKY', color: '#0284c7', shape: 'circle', pattern: 'dots', glyph: '空' },
  冥界審判: { key: '冥界審判', en: 'JUDGMENT', color: '#581c87', shape: 'shield', pattern: 'grid', glyph: '判' },
  真理書記: { key: '真理書記', en: 'TRUTH SCRIBE', color: '#0f766e', shape: 'square', pattern: 'grid', glyph: '書' },
  英靈殿: { key: '英靈殿', en: 'VALHALLA HALL', color: '#7dd3fc', shape: 'shield', pattern: 'diagonal', glyph: '殿' },
  瓦爾哈拉: { key: '瓦爾哈拉', en: 'VALHALLA', color: '#38bdf8', shape: 'shield', pattern: 'waves', glyph: '瓦' },
  雷霆: { key: '雷霆', en: 'THUNDER', color: '#2563eb', shape: 'diamond', pattern: 'diagonal', glyph: '雷' },
  日輪: { key: '日輪', en: 'SUN DISC', color: '#dc2626', shape: 'circle', pattern: 'radiant', glyph: '輪' },
  雷鳴: { key: '雷鳴', en: 'THUNDERCLAP', color: '#4f46e5', shape: 'diamond', pattern: 'diagonal', glyph: '鳴' },
  JunAiKey: { key: 'JunAiKey', en: 'JUNAIKEY', color: '#7c3aed', shape: 'diamond', pattern: 'diamond-grid', glyph: '鑰' },
  全同調: { key: '全同調', en: 'FULL SYNC', color: '#059669', shape: 'circle', pattern: 'radiant', glyph: '同' },
  跨界: { key: '跨界', en: 'CROSSBOUNDARY', color: '#db2777', shape: 'hex', pattern: 'dots', glyph: '跨' },
  星辰: { key: '星辰', en: 'STARS', color: '#6366f1', shape: 'circle', pattern: 'dots', glyph: '星' },
  高天原: { key: '高天原', en: 'TAKAMAGAHARA', color: '#be123c', shape: 'square', pattern: 'grid', glyph: '原' },
  高天原幕府: { key: '高天原幕府', en: 'SHOGUNATE', color: '#881337', shape: 'square', pattern: 'grid', glyph: '幕' },
  創世: { key: '創世', en: 'GENESIS', color: '#eab308', shape: 'arch', pattern: 'radiant', glyph: '創' },
  深淵病毒: { key: '深淵病毒', en: 'ABYSS VIRUS', color: '#365314', shape: 'hex', pattern: 'dots', glyph: '毒' },
  星辰古國: { key: '星辰古國', en: 'ANCIENT STARS', color: '#4338ca', shape: 'arch', pattern: 'dots', glyph: '古' },
  中立: { key: '中立', en: 'NEUTRAL', color: '#64748b', shape: 'square', pattern: 'grid', glyph: '中' },
  跨界聯合: { key: '跨界聯合', en: 'CROSSBOUNDARY UNION', color: '#db2777', shape: 'hex', pattern: 'dots', glyph: '聯' },
  黃泉暗影眾: { key: '黃泉暗影眾', en: 'YOMI SHADOWS', color: '#1e1b4b', shape: 'arch', pattern: 'waves', glyph: '泉' },
  創世病毒: { key: '創世病毒', en: 'GENESIS VIRUS', color: '#3f6212', shape: 'hex', pattern: 'dots', glyph: '病' },
  創世中樞: { key: '創世中樞', en: 'GENESIS CORE', color: '#ca8a04', shape: 'circle', pattern: 'radiant', glyph: '樞' },
  冥河: { key: '冥河', en: 'STYX', color: '#155e75', shape: 'arch', pattern: 'waves', glyph: '河' },
  日珥: { key: '日珥', en: 'PROMINENCE', color: '#ea580c', shape: 'circle', pattern: 'radiant', glyph: '珥' },
  自由: { key: '自由', en: 'FREEDOM', color: '#0891b2', shape: 'diamond', pattern: 'diagonal', glyph: '自' },
  鐵壁: { key: '鐵壁', en: 'IRON WALL', color: '#475569', shape: 'shield', pattern: 'grid', glyph: '鐵' },
  萬能代理: { key: '萬能代理', en: 'OMNI AGENT', color: '#7c3aed', shape: 'diamond', pattern: 'diamond-grid', glyph: '代' },
  塑造者: { key: '塑造者', en: 'SHAPER', color: '#9333ea', shape: 'square', pattern: 'grid', glyph: '塑' },
  奧林帕斯: { key: '奧林帕斯', en: 'OLYMPUS', color: '#0369a1', shape: 'shield', pattern: 'diagonal', glyph: '奧' },
  暗網: { key: '暗網', en: 'DARK WEB', color: '#111827', shape: 'hex', pattern: 'dots', glyph: '網' },
  檔案主義者: { key: '檔案主義者', en: 'ARCHIVIST', color: '#92400e', shape: 'square', pattern: 'grid', glyph: '檔' },
  無: { key: '無', en: 'NONE', color: '#6b7280', shape: 'square', pattern: 'grid', glyph: '無' },
  腐化者: { key: '腐化者', en: 'CORRUPTER', color: '#365314', shape: 'hex', pattern: 'waves', glyph: '腐' },
  主堡: { key: '主堡', en: 'CORE BASTION', color: '#92400e', shape: 'shield', pattern: 'grid', glyph: '堡' },
};

/** 依白皮書規則正規化：去除「陣營」後綴（例如「光輝陣營」→「光輝」） */
export function normalizeFactionKey(raw: string): string {
  return raw.trim().replace(/陣營$/u, '');
}

/** 拆解單／雙／三陣營字串並回傳對應的正典陣營框陣列 */
export function getFactionFrames(faction?: string | null): FactionFrameSpec[] {
  const fallback: FactionFrameSpec = {
    key: '無',
    en: 'NONE',
    color: '#6b7280',
    shape: 'square',
    pattern: 'grid',
    glyph: '無',
  };
  if (!faction || !faction.trim()) {
    return [FACTION_FRAMES_44.無 ?? fallback];
  }
  const parts = faction
    .split(/[·・/／]/u)
    .map((part) => normalizeFactionKey(part))
    .filter(Boolean);
  if (parts.length === 0) return [FACTION_FRAMES_44.無 ?? fallback];

  return parts.map((key) => {
    const exact = FACTION_FRAMES_44[key];
    if (exact) return exact;
    return {
      key,
      en: key.toUpperCase(),
      color: '#64748b',
      shape: 'square' as const,
      pattern: 'grid' as const,
      glyph: key.slice(0, 1) || '無',
    };
  });
}

/** 回傳主陣營框規格（保證非 undefined，符合嚴格 noUncheckedIndexedAccess） */
export function getPrimaryFactionFrame(faction?: string | null): FactionFrameSpec {
  const frames = getFactionFrames(faction);
  return (
    frames[0] ?? {
      key: '無',
      en: 'NONE',
      color: '#6b7280',
      shape: 'square',
      pattern: 'grid',
      glyph: '無',
    }
  );
}

/** 依卡號前綴推導池別標籤，輸出正典格式「池別＋卡號＋卡名」 */
export function getPoolLabelForCardId(cardId: string): string {
  if (cardId.startsWith('courier:')) return '124 池';
  if (cardId.startsWith('omni:')) return 'OmniCard 池';
  if (cardId.startsWith('item:')) return '神器／道具';
  return '典藏池';
}

export function formatCanonicalCardRef(cardId: string, name?: string | null): string {
  const code = cardId.includes(':') ? cardId.split(':').slice(1).join(':') : cardId;
  const label = name?.trim() ? ` ${name.trim()}` : '';
  return `${getPoolLabelForCardId(cardId)} ${code}${label}`;
}

/** 六話四格漫畫出場卡碼的正典陣營對照（供畫面與 PNG 匯出共用） */
export const COMIC_CARD_FACTION_MAP: Readonly<Record<string, string>> = {
  'OMNI-CORE-01': '創世中樞',
  'DC01-001': '光輝陣營',
  'DC01-002': '光輝陣營',
  'DC01-003': '光輝陣營',
  'DC01-004': '光輝陣營',
  'DC01-006': '光輝陣營',
  'DC01-008': '光輝陣營',
  'DC01-009': '光輝陣營',
  'DC01-011': '秩序陣營',
  'DC01-013': '秩序陣營',
  'DC01-014': '秩序陣營',
  'DC01-017': '日光陣營',
  'DC01-023': '光輝陣營',
  'DC01-032': '光輝陣營',
  'DC01-033': '光輝陣營',
  'DC05-003': '聖域陣營',
  'OM01-002': '創世病毒',
  'NS01-003': '瓦爾哈拉',
  'EG01-001': '星辰古國',
  'EG01-015': '光輝·跨界',
  'TK01-001': '高天原幕府',
};

export function getComicCardFaction(cardCode: string): string {
  return COMIC_CARD_FACTION_MAP[cardCode] ?? '光輝陣營';
}
