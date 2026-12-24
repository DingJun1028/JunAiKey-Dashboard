import type { Rarity } from './rpgCatalog';

/**
 * 《萬能元鑰・始源》萬能卡牌現實化・完整系統規劃書 (v8.0)
 * 核心理念：「以策略化解摩擦力，以神器重構生產力」
 */

export interface BattlefieldEnvCard {
  readonly id: string;
  readonly name: string;
  readonly rarity: Rarity;
  readonly glyph: string;
  readonly faction: string;
  readonly accentHex: string;
  readonly difficultyNote: string;
  readonly buffNote: string;
  readonly advice: string;
  readonly flavorText: string;
  /** 番茄鐘預設加速門檻（如暴雨封鎖夜 25 -> 20 分鐘結算） */
  readonly focusMinutesOverride?: number;
  readonly doubleFocusShards?: boolean;
  /** 高強度任務 XP 倍率（如日冕風暴 1.5x） */
  readonly highIntensityXpMult?: number;
  /** 前排戰術格位上限（如靜默領域強制降為 2 格防過載） */
  readonly frontSlotCap?: number;
  readonly noDelayPenalty?: boolean;
  /** 學習/閱讀/日誌額外 XP（如深海壓境 +30 XP） */
  readonly wisdomBonusXp?: number;
  /** 今日第 1 件特急件【速攻】無視上限且額外 +25 星輝 */
  readonly firstQuestHaste?: boolean;
  /** 微儀式提示（如高天原千本鳥居完成即多抽 1 張策略手牌） */
  readonly microRitualPrompt?: string;
}

export const BATTLEFIELD_ENV_CARDS: readonly BattlefieldEnvCard[] = [
  {
    id: 'DC02-007',
    name: '新亞歷山大·暴雨封鎖夜',
    rarity: 'SR',
    glyph: '🌧️',
    faction: '中立陣營',
    accentHex: '#1e6b7b',
    difficultyNote: '對外溝通／遠程聯絡任務標記為高阻礙難度',
    buffNote: '深度專注番茄鐘縮短為 20 分鐘即算結算，且星輝碎片掉落雙倍！',
    advice: '今日減少會議，專心推進需要獨處的深度創作、寫作或研究。',
    flavorText: '凌晨兩點四十五分的冷雨，是特派信使最好的天然掩護。',
    focusMinutesOverride: 20,
    doubleFocusShards: true,
  },
  {
    id: 'DC02-008',
    name: '平流層·烈日日冕風暴',
    rarity: 'UR',
    glyph: '☀️',
    faction: '日光陣營',
    accentHex: '#d97706',
    difficultyNote: '超過 2 小時未推進任務時，未裝備計畫的任務附帶「灼燒」提醒',
    buffNote: '高強度攻堅特急件（≥ 75 XP）完成時獲得 1.5× XP 烈日加成！',
    advice: '趁精力充沛優先清掉前排最硬骨頭的核心攻堅任務。',
    flavorText: '當太陽神不再收斂光芒，整座都會的空氣都開始燃燒。',
    highIntensityXpMult: 1.5,
  },
  {
    id: 'DC02-009',
    name: '斯提克斯·數據靜默領域',
    rarity: 'UR',
    glyph: '🌑',
    faction: '冥界陣營',
    accentHex: '#4f46e5',
    difficultyNote: '前排戰術格位上限強制降為 2 格（防止過載分心）',
    buffNote: '今日暫緩／延後任務不會觸發任何延期封緘扣分！',
    advice: '練習斷捨離，今天只把最重要的 2 件事徹底送達。',
    flavorText: '在靜默領域裡，過度的情報交換只會加速你的崩潰。',
    frontSlotCap: 2,
    noDelayPenalty: true,
  },
  {
    id: 'DC03-005',
    name: '亞特蘭提斯·深海壓境',
    rarity: 'UR',
    glyph: '🌊',
    faction: '海域陣營',
    accentHex: '#0284c7',
    difficultyNote: '前排中央格陷入【淹沒 1】，建議先做 5 分鐘迎戰準備',
    buffNote: '所有學習、閱讀、萬能筆記與主堡日誌任務額外 +30 XP！',
    advice: '放慢節奏，適合深度閱讀、撰寫 OmniNote 與知識歸檔。',
    flavorText: '整座城市都建在運河之上——只要打開水閘，這裡就是亞特蘭提斯。',
    wisdomBonusXp: 30,
  },
  {
    id: 'NS01-007',
    name: '彩虹橋·跨維度傳送陣',
    rarity: 'UR',
    glyph: '🌈',
    faction: '瓦爾哈拉',
    accentHex: '#00a8c6',
    difficultyNote: '無負面難度！跨界傳送陣全面暢通',
    buffNote: '今日第 1 件特急件自動獲【速攻】，完成額外 +25 星輝碎片！',
    advice: '非常適合用來啟動拖延很久的跨週大專案！',
    flavorText: '七彩光束貫穿雲層的瞬間，兩個神域的戰場正式連為一體。',
    firstQuestHaste: true,
  },
  {
    id: 'TK01-009',
    name: '高天原·霓虹千本鳥居',
    rarity: 'UR',
    glyph: '⛩️',
    faction: '高天原幕府',
    accentHex: '#dc2626',
    difficultyNote: '觸發隨機微儀式（喝水 300ml 或拉筋 3 分鐘）',
    buffNote: '完成微儀式立即多抽 1 張當日策略破局手牌（+10 XP）！',
    advice: '用輕巧的正回饋微儀式帶動一整天的心流節奏。',
    flavorText: '朱紅色的古典木柱上流動著青藍全息符文，每穿過一座鳥居便踏入一層新的結界。',
    microRitualPrompt: '微儀式：起身喝水 300ml 並伸展肩頸 60 秒',
  },
];

export type ArtifactEquipSlot = 'weapon' | 'relic' | 'module';

export type SystemModuleFeatureKey =
  | 'ai_writer'
  | 'daily_calendar'
  | 'smart_reminder'
  | 'card_zoom'
  | 'order_pomodoro_lamp'
  | 'life_tracker'
  | 'memo_vault';

export interface EquippableArtifactDef {
  readonly id: string;
  readonly collectionId: string;
  readonly name: string;
  readonly slot: ArtifactEquipSlot;
  readonly slotLabel: string;
  readonly rarity: Rarity;
  readonly glyph: string;
  readonly unlockCostShards: number;
  readonly systemModuleKey?: SystemModuleFeatureKey;
  readonly systemEffectTitle: string;
  readonly systemEffectDesc: string;
  readonly flavorText: string;
}

export const EQUIPPABLE_ARTIFACTS: readonly EquippableArtifactDef[] = [
  {
    id: 'DC01-007',
    collectionId: 'item:DC01-007',
    name: '純銀羽翼刺針手杖',
    slot: 'weapon',
    slotLabel: '專屬武器',
    rarity: 'SEC',
    glyph: '🗡️',
    unlockCostShards: 120,
    systemEffectTitle: '解鎖「一鍵刺針破緘」特權按鈕',
    systemEffectDesc: '每週 1 次於任務卡直接清除【封緘】標籤並保留 100% 獎勵 +10 碎片。',
    flavorText: '沒有破空聲，也沒有火花；等警報響起時，切口早已凍結。',
  },
  {
    id: 'DC01-013',
    collectionId: 'item:DC01-013',
    name: '埃癸斯全息神盾',
    slot: 'weapon',
    slotLabel: '專屬防具',
    rarity: 'SSR',
    glyph: '🛡️',
    unlockCostShards: 100,
    systemEffectTitle: '解鎖「防打斷護盾」專注屏障',
    systemEffectDesc: '啟動番茄鐘或任務迎戰時，自動攔截雜訊提醒並轉存靈感至後場收件匣。',
    flavorText: '六角形力場折射的不只是光線，還有敵人徒勞無功的攻勢。',
  },
  {
    id: 'OM01-002',
    collectionId: 'item:OM01-002',
    name: '時間沙漏：熵增逆轉儀',
    slot: 'weapon',
    slotLabel: '時空武器・聖物',
    rarity: 'UR',
    glyph: '⏳',
    unlockCostShards: 140,
    systemEffectTitle: '解鎖「拖延時間回滾」按鈕',
    systemEffectDesc: '將卡關／逾期封緘任務一鍵重置為「0 費 5 分鐘微任務」，心理壓力歸零！',
    flavorText: '沙粒向上飄浮的瞬間，連光速信使的步伐也陷入了凝固的時空琥珀。',
  },
  {
    id: 'DC01-006',
    collectionId: 'item:DC01-006',
    name: '機密公事包：原初協議',
    slot: 'relic',
    slotLabel: '專屬寶具',
    rarity: 'SSR',
    glyph: '💼',
    unlockCostShards: 100,
    systemEffectTitle: '解鎖「白金雙蛇加速器」',
    systemEffectDesc: '每日完成前 3 件特急件自動 +10% XP & +10 碎片，並啟用白金計時介面。',
    flavorText: '箱蓋彈開的瞬間，整座城市的警報屏由赤紅轉為純青。',
  },
  {
    id: 'DC01-032',
    collectionId: 'item:DC01-032',
    name: '光芒刻印金屬板',
    slot: 'relic',
    slotLabel: '專屬聖物',
    rarity: 'UR',
    glyph: '📜',
    unlockCostShards: 120,
    systemEffectTitle: '解鎖「智慧降費演算法」',
    systemEffectDesc: '主動斷捨離／歸檔 1 件瑣事時，為最重任務減壓並額外給予 +15 碎片。',
    flavorText: '刻滿黃金律法代碼的懸浮聖典，每一道波紋都在改寫戰場的能量分配。',
  },
  {
    id: 'DC01-033',
    collectionId: 'item:DC01-033',
    name: '萬用加密導航終端',
    slot: 'relic',
    slotLabel: '專屬寶具',
    rarity: 'SR',
    glyph: '🧭',
    unlockCostShards: 90,
    systemEffectTitle: '解鎖「晨間預覽雷達」',
    systemEffectDesc: '主堡頂部自動標示「今日最難 vs 最簡單」各 1 件任務，零選擇癱瘓！',
    flavorText: '只要衛星地圖還在更新，第七裝甲連就永遠攔不住早班電車的路線。',
  },
  {
    id: 'DC05-003',
    collectionId: 'item:DC05-003',
    name: '永恆聖火提燈',
    slot: 'relic',
    slotLabel: '專屬聖物',
    rarity: 'SSR',
    glyph: '🏮',
    unlockCostShards: 110,
    systemEffectTitle: '解鎖「姿態連擊保險」',
    systemEffectDesc: '習慣連擊斷鏈保護，且每日打卡額外 +5 XP 與聖火守護。',
    flavorText: '溫暖的光芒驅散了深海的寒意與暗網的陰霾，指引著迷途者的歸途。',
  },
  {
    id: 'EG01-015',
    collectionId: 'item:EG01-015',
    name: '星軌校準羅盤：三重協議',
    slot: 'relic',
    slotLabel: '專屬寶具',
    rarity: 'UR',
    glyph: '🧭',
    unlockCostShards: 130,
    systemEffectTitle: '解鎖「全神域跨界計分」',
    systemEffectDesc: '完成任務同時為 2 枚元素充能，加速觸發【維度同調 4】額外 +20% 共鳴！',
    flavorText: '融合三大神域演算法的黃金羅盤，無論身處哪個維度都能指明正北航向。',
  },
  // ── 系統神具模組卡（抽到裝備即開啟對應 App 功能；拔掉時功能即時消失）──
  {
    id: 'OM01-012',
    collectionId: 'item:OM01-012',
    name: '創世鵝毛筆：AI全息編撰器',
    slot: 'module',
    slotLabel: '系統神具模組',
    rarity: 'UR',
    glyph: '🪶',
    unlockCostShards: 80,
    systemModuleKey: 'ai_writer',
    systemEffectTitle: '啟動「AI 全息助寫＆貼上自動排版」',
    systemEffectDesc: '裝備後於日記／萬能筆記／每日筆記啟用：貼上自動優化排版列點、自動抓標題、AI 增量擴寫、摘要濃縮、保留原文與一鍵翻譯；拔掉後即切回純手寫模式。',
    flavorText: '鵝毛落紙的瞬間，雜亂的字句自動排列成星軌般的智慧結晶。',
  },
  {
    id: 'OM01-013',
    collectionId: 'item:OM01-013',
    name: '時序星曆儀：每日筆記與月曆',
    slot: 'module',
    slotLabel: '系統神具模組',
    rarity: 'UR',
    glyph: '📅',
    unlockCostShards: 80,
    systemModuleKey: 'daily_calendar',
    systemEffectTitle: '啟動「每日筆記 × 互動月曆 × 活動待辦」',
    systemEffectDesc: '裝備後開啟月曆每日筆記三合一指揮艙，可依日期寫筆記、排程活動並一鍵推入 2×2 四象限；拔掉時此模組將收起鎖定。',
    flavorText: '十二星宮與日晷重疊之處，每一天都能被精準錨定與回溯。',
  },
  {
    id: 'OM01-014',
    collectionId: 'item:OM01-014',
    name: '荷米斯鈴鐺：智慧提醒鬧鐘',
    slot: 'module',
    slotLabel: '系統神具模組',
    rarity: 'SSR',
    glyph: '🔔',
    unlockCostShards: 70,
    systemModuleKey: 'smart_reminder',
    systemEffectTitle: '啟動「智慧定時提醒與系統推播」',
    systemEffectDesc: '裝備後啟用定時提醒、每日/每週重複、15 分鐘延後與完成領獎；拔掉時提醒鬧鐘與背景響鈴即時暫停。',
    flavorText: '清脆的銀鈴響徹維度，提醒信使絕不錯過任何重要約定。',
  },
  {
    id: 'OM01-015',
    collectionId: 'item:OM01-015',
    name: '全視之鏡：63×88 卡面放大鏡',
    slot: 'module',
    slotLabel: '系統神具模組',
    rarity: 'SR',
    glyph: '🔍',
    unlockCostShards: 50,
    systemModuleKey: 'card_zoom',
    systemEffectTitle: '啟動「全站卡牌長按放大檢視」',
    systemEffectDesc: '裝備後長按任何手牌、神器、英雄或 124 圖鑑卡面 0.4 秒即可放大欣賞 63×88 新藝術精裝詳情；拔掉時長按放大即刻失效。',
    flavorText: '凝視鏡面超過半瞬，每張卡牌背後的創世銘文便會清晰浮現。',
  },
  {
    id: 'OM01-016',
    collectionId: 'item:OM01-016',
    name: '秩序蕃茄燈：雅典娜埃癸斯心流琉璃燈',
    slot: 'module',
    slotLabel: '系統神具模組',
    rarity: 'UR',
    glyph: '🏮',
    unlockCostShards: 75,
    systemModuleKey: 'order_pomodoro_lamp',
    systemEffectTitle: '啟動「秩序蕃茄燈・全螢幕專注桌燈與白噪音」',
    systemEffectDesc: '裝備後開啟秩序陣營琉璃蕃茄桌燈：支援 2/25/50 分專注與休整、正計時模式、四色秩序光暈亮度調節、雨聲／壁爐／432Hz 環境音、螢幕常亮與四象限／目標直連；拔掉即熄燈鎖定。',
    flavorText: '當藍金琉璃燈芯點亮，一切混亂與雜訊皆止步於埃癸斯六角力場之外。',
  },
  {
    id: 'OM01-017',
    collectionId: 'item:OM01-017',
    name: '生命星盤儀：全方位生活追蹤艙',
    slot: 'module',
    slotLabel: '系統神具模組',
    rarity: 'UR',
    glyph: '📊',
    unlockCostShards: 85,
    systemModuleKey: 'life_tracker',
    systemEffectTitle: '啟動「心情・飲食・記帳・目標進度・睡眠體重・印記統計」',
    systemEffectDesc: '裝備後開啟全方位生命追蹤（5色心情日記、三餐飲食、內建計算機記帳本、目標進度+1/+5/+10直連番茄/正計時、體重/睡眠/生理期與統計報表），可獨立開關各子模組；拔掉即收起。',
    flavorText: '每一餐飲食、每一筆收支與每一次心跳起伏，皆化作維度成長的黃金軌跡。',
  },
  {
    id: 'OM01-018',
    collectionId: 'item:OM01-018',
    name: '記憶方舟盒：心願・紀念・奇思妙想',
    slot: 'module',
    slotLabel: '系統神具模組',
    rarity: 'SSR',
    glyph: '🗂️',
    unlockCostShards: 75,
    systemModuleKey: 'memo_vault',
    systemEffectTitle: '啟動「心願清單・紀念時刻・奇思妙想・資料夾備忘」',
    systemEffectDesc: '裝備後開啟 2×2 靈感備忘方舟（心願天數追蹤與圓夢結算、紀念日倒數/累計、奇思妙想一鍵轉任務、彩色資料夾備忘錄與全域搜尋）；拔掉即封印方舟。',
    flavorText: '將尚未實現的心願與閃過腦海的奇思妙想封入方舟，終有一日全數降臨現實。',
  },
];

export const SYSTEM_MODULE_ARTIFACTS: readonly EquippableArtifactDef[] = EQUIPPABLE_ARTIFACTS.filter(
  (a) => a.slot === 'module'
);

export function getSystemModuleArtifactByKey(
  key: SystemModuleFeatureKey
): EquippableArtifactDef | undefined {
  return SYSTEM_MODULE_ARTIFACTS.find((a) => a.systemModuleKey === key);
}

export interface EnemyObstacleCard {
  readonly id: 'obs-perfectionism' | 'obs-overload' | 'obs-noise' | 'obs-styx-gravity' | 'obs-boss-entropy';
  readonly name: string;
  readonly glyph: string;
  readonly effect: string;
  readonly armorLayers: number;
  readonly counterHint: string;
  readonly isBoss?: boolean;
}

export const ENEMY_OBSTACLE_CARDS: readonly EnemyObstacleCard[] = [
  {
    id: 'obs-perfectionism',
    name: '完美主義封緘',
    glyph: '🧊',
    effect: '啟動摩擦力上升：「必須一次做到 100 分才能簽收」',
    armorLayers: 1,
    counterHint: '建議打出【零度潛行】或【和風特派·2分鐘拔刀】破除完美主義！',
  },
  {
    id: 'obs-overload',
    name: '巨獸級資訊過載',
    glyph: '🐉',
    effect: '大型任務套上 3 層厚重護甲（需分 3 次專注衝刺或拆解破甲）',
    armorLayers: 3,
    counterHint: '建議打出【零度潛行】無視護甲，或【時空通關令】拆出 5 分鐘微任務！',
  },
  {
    id: 'obs-noise',
    name: '訊號干擾雜訊',
    glyph: '📡',
    effect: '執行期間極易受社群通知、訊息或突發雜念打斷',
    armorLayers: 1,
    counterHint: '建議打出【標準特派】全螢幕鎖定，或【水星全息殘影】暫存雜念！',
  },
  {
    id: 'obs-styx-gravity',
    name: '斯提克斯拖延引力',
    glyph: '⛓️',
    effect: '曾被延後拖延的任務自帶心理阻力，啟動前需先暖身微行動',
    armorLayers: 2,
    counterHint: '建議打出【協議覆寫】無痛降維，或【時空錨定】今日絕對承諾雙倍獎勵！',
  },
];

export const BOSS_OBSTACLE_CARD: EnemyObstacleCard = {
  id: 'obs-boss-entropy',
  name: '終焉熵增領主壓迫',
  glyph: '👑',
  effect: '史詩級大型目標的終極阻力護盾，清場即享 1.5× 戰利品與魂能！',
  armorLayers: 3,
  counterHint: '建議消耗水晶召喚【正典援軍／超維必殺】或施放【主神星盤技能】一舉擊破！',
  isBoss: true,
};

export interface StrategyHandCard {
  readonly id: 'DC01-001' | 'DC01-002' | 'DC01-008' | 'DC01-009' | 'DC01-010' | 'TK01-007' | 'OM01-011';
  readonly name: string;
  readonly rarity: Rarity;
  readonly glyph: string;
  readonly gameEffect: string;
  readonly realityActionLabel: string;
  readonly realityEffectDesc: string;
  readonly countersObstacleIds: readonly EnemyObstacleCard['id'][];
  readonly flavorText: string;
}

export const STRATEGY_HAND_CARDS: readonly StrategyHandCard[] = [
  {
    id: 'DC01-001',
    name: '標準特派·荷米斯',
    rarity: 'SSR',
    glyph: '⚡',
    gameEffect: '進場【速攻】＋【封緘 1】',
    realityActionLabel: '鎖定干擾源・單一專注',
    realityEffectDesc: '開啟 25 分鐘單一任務專注護盾，隱藏雜訊減少選擇焦慮。',
    countersObstacleIds: ['obs-noise', 'obs-perfectionism'],
    flavorText: '只要這座城市還有人等待真相，特快專遞就永遠不會打烊。',
  },
  {
    id: 'DC01-002',
    name: '零度潛行·白銀荷米斯',
    rarity: 'SEC',
    glyph: '🗡️',
    gameEffect: '【隱匿】＋無視護甲與陷阱',
    realityActionLabel: '直接切入核心・最醜初稿通關',
    realityEffectDesc: '直接擊碎【巨獸級資訊過載】3 層護甲，先寫出最醜初稿即算通過！',
    countersObstacleIds: ['obs-overload', 'obs-perfectionism'],
    flavorText: '在信號歸零的真空地帶，連影子都無法追上銀色刺針的軌跡。',
  },
  {
    id: 'DC01-008',
    name: '協議覆寫·四維同調',
    rarity: 'SR',
    glyph: '🔄',
    gameEffect: '無損切換角色形態',
    realityActionLabel: '無痛降維・低耗能版簽收',
    realityEffectDesc: '保留任務進度，直接切換為低耗能版本（例：1h → 15m），依然算完成簽收！',
    countersObstacleIds: ['obs-styx-gravity', 'obs-overload'],
    flavorText: '不同街區需要不同的通行證，但執行任務的永遠是同一個人。',
  },
  {
    id: 'DC01-009',
    name: '時空通關令：特急件',
    rarity: 'R',
    glyph: '🎫',
    gameEffect: '單位回手且費用 -2',
    realityActionLabel: '合法暫緩・生成 5 分鐘前哨微任務',
    realityEffectDesc: '無懲罰將卡關任務退回後排，自動生成 1 件 5 分鐘可完成的微任務！',
    countersObstacleIds: ['obs-overload', 'obs-styx-gravity'],
    flavorText: '抱歉，先生們。這是一封最高密級的加急信件。',
  },
  {
    id: 'DC01-010',
    name: '水星全息殘影',
    rarity: 'R',
    glyph: '🪞',
    gameEffect: '【陷阱】召喚 0/2 誘餌承受攻擊',
    realityActionLabel: '雜念暫存器・轉存分心念頭',
    realityEffectDesc: '把突發雜念丟進全息誘餌（熵減收件匣），本尊專注不被打斷！',
    countersObstacleIds: ['obs-noise'],
    flavorText: '留在重力場中央的只是一隻倒計時手提箱，真正的信使早已站在鐘樓頂端。',
  },
  {
    id: 'TK01-007',
    name: '和風特派·羽織風衣荷米斯',
    rarity: 'UR',
    glyph: '⚔️',
    gameEffect: '【劍氣拔刀】',
    realityActionLabel: '2 分鐘極速拔刀（+15 XP）',
    realityEffectDesc: '啟動 120 秒倒數，只要打開檔案或寫下第一句即「拔刀成功」領 +15 XP！',
    countersObstacleIds: ['obs-perfectionism', 'obs-styx-gravity'],
    flavorText: '換上大正風情的白金羽織，跨越千重鳥居的特快專遞準時抵達。',
  },
  {
    id: 'OM01-011',
    name: '時空錨定：拒絕回滾',
    rarity: 'SR',
    glyph: '⚓',
    gameEffect: '免疫放逐、洗回與延後',
    realityActionLabel: '今日絕對承諾（雙倍星輝與 XP）',
    realityEffectDesc: '鎖定 1 件今天必完成的核心任務，簽收時獲得 2× XP 與星輝碎片！',
    countersObstacleIds: ['obs-styx-gravity', 'obs-noise'],
    flavorText: '我們的記憶與羈絆早已刻入底層邏輯，絕不允許任何人將其輕易刪除。',
  },
];

export function getEnvCardById(id: string): BattlefieldEnvCard {
  return BATTLEFIELD_ENV_CARDS.find((c) => c.id === id) ?? BATTLEFIELD_ENV_CARDS[0]!;
}

export function getArtifactById(id: string | null | undefined): EquippableArtifactDef | null {
  if (!id) return null;
  return EQUIPPABLE_ARTIFACTS.find((a) => a.id === id) ?? null;
}

export function getStrategyCardById(id: string): StrategyHandCard | null {
  return STRATEGY_HAND_CARDS.find((c) => c.id === id) ?? null;
}

// ============================================================================
// 水晶召喚：正典 124 卡援軍與超維必殺池（精選五大神域正典卡，零首屏膨脹）
// ============================================================================

export type PatronFactionId = 'olympus' | 'valhalla' | 'heliopolis' | 'takamagahara';

export interface CanonSummonAllyDef {
  readonly id: string;
  readonly name: string;
  readonly rarity: Rarity;
  readonly faction: string;
  readonly domain: PatronFactionId;
  readonly glyph: string;
  readonly tier: 'ally' | 'supreme';
  readonly breakCount: number; // 12💎 援軍破 2 張；25💎 超維必殺清全場 (99)
  readonly effectNote: string;
}

export const CANON_SUMMON_ALLIES: readonly CanonSummonAllyDef[] = [
  // 奧林匹斯援軍
  { id: 'DC01-003', name: '耀金神官·使徒荷米斯', rarity: 'UR', faction: '奧林匹斯', domain: 'olympus', glyph: '✨', tier: 'ally', breakCount: 2, effectNote: '聖殿律法降臨：一次擊破 2 張敵牌，並充能奧林匹斯同調 +1' },
  { id: 'DC01-012', name: '秩序女神·量子雅典娜', rarity: 'UR', faction: '奧林匹斯', domain: 'olympus', glyph: '🦉', tier: 'ally', breakCount: 2, effectNote: '戰術預判破盾：一次擊破 2 張敵牌，並展開專注護盾' },
  { id: 'DC02-001', name: '白晝主神·日光阿波羅', rarity: 'UR', faction: '奧林匹斯', domain: 'olympus', glyph: '🏹', tier: 'ally', breakCount: 2, effectNote: '光箭貫穿護甲：一次擊破 2 張敵牌，額外 +15 XP' },
  // 瓦爾哈拉援軍
  { id: 'NS01-001', name: '雷霆工匠·超頻索爾', rarity: 'UR', faction: '瓦爾哈拉重工', domain: 'valhalla', glyph: '🔨', tier: 'ally', breakCount: 2, effectNote: '雷神之鎚粉碎重甲：一次擊破 2 張敵牌並充能瓦爾哈拉 +1' },
  { id: 'NS01-004', name: '全知機神·量子奧丁', rarity: 'UR', faction: '瓦爾哈拉重工', domain: 'valhalla', glyph: '👁️', tier: 'ally', breakCount: 2, effectNote: '雙鴉洞察弱點：一次擊破 2 張敵牌並返還 +4 💎 水晶' },
  { id: 'NS01-005', name: '光輝女武神·布倫希爾德', rarity: 'SSR', faction: '瓦爾哈拉重工', domain: 'valhalla', glyph: '🪽', tier: 'ally', breakCount: 2, effectNote: '英靈殿突擊：一次擊破 2 張敵牌並 +15 XP' },
  // 星辰古國援軍
  { id: 'EG01-001', name: '永恆太陽船·拉神', rarity: 'UR', faction: '星辰古國', domain: 'heliopolis', glyph: '☀️', tier: 'ally', breakCount: 2, effectNote: '熾陽淨化阻礙：一次擊破 2 張敵牌並充能星辰古國 +1' },
  { id: 'EG01-004', name: '靈魂天秤·量子阿努比斯', rarity: 'SSR', faction: '星辰古國', domain: 'heliopolis', glyph: '⚖️', tier: 'ally', breakCount: 2, effectNote: '審判拖延引力：一次擊破 2 張敵牌並獲得 +1 ◈ 魂能' },
  { id: 'EG01-005', name: '真理羽翼·瑪阿特女神', rarity: 'SSR', faction: '星辰古國', domain: 'heliopolis', glyph: '🪶', tier: 'ally', breakCount: 2, effectNote: '真理秩序重整：一次擊破 2 張敵牌並恢復 +10 🔷 法力' },
  // 高天原援軍
  { id: 'TK01-001', name: '日輪巫女·天照大神', rarity: 'UR', faction: '高天原幕府', domain: 'takamagahara', glyph: '⛩️', tier: 'ally', breakCount: 2, effectNote: '天照神光驅散雜訊：一次擊破 2 張敵牌並充能高天原 +1' },
  { id: 'TK01-004', name: '雷嵐劍聖·須佐之男', rarity: 'UR', faction: '高天原幕府', domain: 'takamagahara', glyph: '⚔️', tier: 'ally', breakCount: 2, effectNote: '十拳劍斬斷拖延：一次擊破 2 張敵牌並啟動拔刀加成 +15 XP' },
  { id: 'TK01-006', name: '月讀陰陽師·靜夜神官', rarity: 'SSR', faction: '高天原幕府', domain: 'takamagahara', glyph: '🌙', tier: 'ally', breakCount: 2, effectNote: '靜夜結界護航：一次擊破 2 張敵牌並展開防打斷護盾' },
  // 超維必殺傳說（25 💎 清全場 + 1.5x）
  { id: 'OM01-003', name: '創世特派·全維度使徒荷米斯', rarity: 'SEC', faction: '創世中樞', domain: 'olympus', glyph: '👑', tier: 'supreme', breakCount: 99, effectNote: '超維降臨：一鍵清場全部敵方阻礙牌，賦予本場 1.5× 完成獎勵！' },
  { id: 'OM01-005', name: '光速神盾·赫爾墨斯＆雅典娜', rarity: 'SEC', faction: '創世中樞', domain: 'valhalla', glyph: '⚡', tier: 'supreme', breakCount: 99, effectNote: '雙神合體衝擊：一鍵粉碎全部阻礙與領主護盾，賦予 1.5× 獎勵！' },
  { id: 'OM01-008', name: '拉 × 天照：雙日永恆耀斑', rarity: 'SEC', faction: '創世中樞', domain: 'heliopolis', glyph: '🌟', tier: 'supreme', breakCount: 99, effectNote: '雙日耀斑焚盡摩擦力：一鍵清場全部阻礙牌，賦予 1.5× 獎勵！' },
  { id: 'OM01-012', name: '萬能元鑰·始源覺醒核心', rarity: 'SEC', faction: '創世中樞', domain: 'takamagahara', glyph: '⚿', tier: 'supreme', breakCount: 99, effectNote: '母牌原初解放：一鍵清場全部敵牌＋領主壓迫，賦予 1.5× 獎勵！' },
];

// ============================================================================
// 四大陣營主神與互動式「主神星盤」技能樹（萬能精靈消耗法力 🔷 施放）
// ============================================================================

export type PatronSkillEffectType =
  | 'break1_xp15'
  | 'shield_shatter_armor'
  | 'break2_refund_crystal10'
  | 'break1_draw_hand'
  | 'boost_xp25_shatter'
  | 'break3_soul1'
  | 'break1_crystal12'
  | 'break1_starlight1_unseal'
  | 'clear_all_shards20'
  | 'break1_quickdraw'
  | 'break2_shield_cleanse'
  | 'clear_all_overdrive';

export interface PatronStarSkillDef {
  readonly id: string;
  readonly tier: 1 | 2 | 3;
  readonly name: string;
  readonly glyph: string;
  readonly manaCost: number;
  readonly unlockCostShards: number;
  readonly requiresSkillId?: string;
  readonly desc: string;
  readonly effectType: PatronSkillEffectType;
  /** 星盤 SVG 座標 (viewBox 0 0 320 180) */
  readonly starX: number;
  readonly starY: number;
}

export interface PatronDeityDef {
  readonly id: PatronFactionId;
  readonly name: string;
  readonly title: string;
  readonly factionName: string;
  readonly glyph: string;
  readonly accentHex: string;
  readonly passiveTitle: string;
  readonly passiveDesc: string;
  readonly skills: readonly PatronStarSkillDef[];
}

export const PATRON_DEITIES: readonly PatronDeityDef[] = [
  {
    id: 'olympus',
    name: '神王・宙斯',
    title: '奧林匹斯雷霆主神',
    factionName: '奧林匹斯陣營',
    glyph: '⚡',
    accentHex: '#00a8c6',
    passiveTitle: '天穹先攻律令',
    passiveDesc: 'R1 前排主戰特急件簽收時額外 +15% XP，雷霆破局效率提升。',
    skills: [
      {
        id: 'zeus-bolt',
        tier: 1,
        name: '雷霆審判',
        glyph: '⚡',
        manaCost: 15,
        unlockCostShards: 0,
        desc: '擊破 1 張敵方阻礙牌，並為本場任務額外附加 +15 XP。',
        effectType: 'break1_xp15',
        starX: 66,
        starY: 122,
      },
      {
        id: 'zeus-aegis',
        tier: 2,
        name: '埃癸斯天盾',
        glyph: '🛡️',
        manaCost: 25,
        unlockCostShards: 35,
        requiresSkillId: 'zeus-bolt',
        desc: '展開防打斷專注護盾，並直接粉碎當前所有敵牌護甲（破除 1 張）。',
        effectType: 'shield_shatter_armor',
        starX: 160,
        starY: 56,
      },
      {
        id: 'zeus-wrath',
        tier: 3,
        name: '奧林匹斯天罰',
        glyph: '🌩️',
        manaCost: 35,
        unlockCostShards: 70,
        requiresSkillId: 'zeus-aegis',
        desc: '天雷連擊一次擊破 2 張敵方阻礙牌，並立即回充 +10 💎 元素水晶！',
        effectType: 'break2_refund_crystal10',
        starX: 254,
        starY: 112,
      },
    ],
  },
  {
    id: 'valhalla',
    name: '全知・奧丁',
    title: '瓦爾哈拉重工主神',
    factionName: '瓦爾哈拉陣營',
    glyph: '👁️',
    accentHex: '#dc2626',
    passiveTitle: '英靈攻堅狂熱',
    passiveDesc: '高強度攻堅任務（≥75 XP）簽收時額外 +20% XP，專剋大型重甲目標。',
    skills: [
      {
        id: 'odin-sight',
        tier: 1,
        name: '全知雙鴉視野',
        glyph: '👁️',
        manaCost: 15,
        unlockCostShards: 0,
        desc: '看穿敵牌破綻擊破 1 張阻礙，並為今日免費補抽 1 張策略破局手牌。',
        effectType: 'break1_draw_hand',
        starX: 64,
        starY: 116,
      },
      {
        id: 'odin-warcry',
        tier: 2,
        name: '瓦爾哈拉戰嚎',
        glyph: '🪓',
        manaCost: 25,
        unlockCostShards: 35,
        requiresSkillId: 'odin-sight',
        desc: '擊破 1 張敵牌、粉碎全場重甲，並賦予本場額外 +25 XP 攻堅加成。',
        effectType: 'boost_xp25_shatter',
        starX: 160,
        starY: 52,
      },
      {
        id: 'odin-ragnarok',
        tier: 3,
        name: '諸神黃昏突破',
        glyph: '🔥',
        manaCost: 35,
        unlockCostShards: 70,
        requiresSkillId: 'odin-warcry',
        desc: '狂暴突破一次擊碎 3 張敵方阻礙牌（含領主壓迫），並獲得 +1 ◈ 魂能！',
        effectType: 'break3_soul1',
        starX: 256,
        starY: 118,
      },
    ],
  },
  {
    id: 'heliopolis',
    name: '太陽神・拉',
    title: '星辰古國真理主神',
    factionName: '星辰古國陣營',
    glyph: '☀️',
    accentHex: '#d97706',
    passiveTitle: '太陽舟智慧光輝',
    passiveDesc: '學習／閱讀／星辰古國任務額外 +20 XP，且在線水晶回復體驗更豐沛。',
    skills: [
      {
        id: 'ra-purify',
        tier: 1,
        name: '熾陽淨化術',
        glyph: '☀️',
        manaCost: 15,
        unlockCostShards: 0,
        desc: '淨化 1 張敵方阻礙牌，並瞬間湧現 +12 💎 元素水晶供立即出牌！',
        effectType: 'break1_crystal12',
        starX: 68,
        starY: 120,
      },
      {
        id: 'ra-maat',
        tier: 2,
        name: '瑪阿特靈魂校準',
        glyph: '⚖️',
        manaCost: 25,
        unlockCostShards: 35,
        requiresSkillId: 'ra-purify',
        desc: '擊破 1 張敵牌、清除任務延期封緘並直接獲得 +1 ✦ 星輝。',
        effectType: 'break1_starlight1_unseal',
        starX: 160,
        starY: 48,
      },
      {
        id: 'ra-flare',
        tier: 3,
        name: '雙日永恆耀斑',
        glyph: '🌟',
        manaCost: 35,
        unlockCostShards: 70,
        requiresSkillId: 'ra-maat',
        desc: '耀斑焚盡全場所有敵方阻礙牌，並額外贈送 +20 ✦ 原初碎片！',
        effectType: 'clear_all_shards20',
        starX: 252,
        starY: 120,
      },
    ],
  },
  {
    id: 'takamagahara',
    name: '天照大神',
    title: '高天原幕府日輪主神',
    factionName: '高天原陣營',
    glyph: '⛩️',
    accentHex: '#059669',
    passiveTitle: '千本鳥居心流祝福',
    passiveDesc: '番茄專注／休憩儀式任務額外 +25% 獎勵，最擅長 2 分鐘極速破除拖延。',
    skills: [
      {
        id: 'ama-blade',
        tier: 1,
        name: '天叢雲拔刀',
        glyph: '⚔️',
        manaCost: 15,
        unlockCostShards: 0,
        desc: '一閃擊破 1 張阻礙牌，並立刻開啟 120 秒極速拔刀儀（拔刀領 +15 XP）。',
        effectType: 'break1_quickdraw',
        starX: 66,
        starY: 118,
      },
      {
        id: 'ama-mirror',
        tier: 2,
        name: '八咫鏡清心結界',
        glyph: '🌸',
        manaCost: 25,
        unlockCostShards: 35,
        requiresSkillId: 'ama-blade',
        desc: '映照並破除 2 張敵方阻礙牌，同時展開防打斷結界護盾。',
        effectType: 'break2_shield_cleanse',
        starX: 160,
        starY: 54,
      },
      {
        id: 'ama-iwato',
        tier: 3,
        name: '天岩戶開門大典',
        glyph: '⛩️',
        manaCost: 35,
        unlockCostShards: 70,
        requiresSkillId: 'ama-mirror',
        desc: '日輪重現清場所有敵方阻礙牌，並賦予本場 1.5× 任務獎勵與 2× 星輝！',
        effectType: 'clear_all_overdrive',
        starX: 254,
        starY: 116,
      },
    ],
  },
];

export function getPatronDeityById(id: PatronFactionId): PatronDeityDef {
  return PATRON_DEITIES.find((d) => d.id === id) ?? PATRON_DEITIES[0]!;
}

export function getPatronSkillById(skillId: string): { deity: PatronDeityDef; skill: PatronStarSkillDef } | null {
  for (const deity of PATRON_DEITIES) {
    const skill = deity.skills.find((s) => s.id === skillId);
    if (skill) return { deity, skill };
  }
  return null;
}

