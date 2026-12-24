/**
 * 《萬能卡牌・維度信使》v8.3 四大神域 × 五大英雄陣營 × 60 技能三系星盤正典資料庫
 *
 * 世界觀與劇情對齊《第三回合的無聲簽收》AI 動畫劇分鏡手冊與神域地圖：
 * - 玩家固定扮演「標準特派・荷米斯」（奧林匹斯神域・光輝英雄陣營），本尊星盤永久生效。
 * - 經驗成長獲得「萬能元素碎片」，交給萬能精靈進行「主神供養」開啟更深層星盤，
 *   並可請萬能精靈與四大盟軍陣營締結「血誓同盟」、高舉盟軍陣營旗化身為主神：
 *     1. 奧林匹斯神域・秩序英雄陣營：智略神盾・雅典娜 (DC01-011)
 *     2. 瓦爾哈拉神域・瓦爾哈拉重工陣營：雷霆重錘・機甲索爾 (NS01-003)
 *     3. 赫利奧波利斯神域・星辰古國陣營：太陽船領航者・量子拉 (EG01-001)
 *     4. 高天原幕府神域・高天原幕府陣營：天照大御神・光輝女皇 (TK01-001)
 * - 每個陣營英雄星盤擁有完整 60 技能 = 三大系別 × 每系 20 技能（15 主動 + 45 被動），
 *   使用遊戲中獲得的「星盤碎片」點亮解鎖。
 */

export type GreatRealmId = 'olympus' | 'valhalla' | 'heliopolis' | 'takamagahara';
export type AllyFactionId = 'order' | 'valhalla' | 'star_kingdom' | 'takamagahara';
export type HeroFactionId = 'radiant' | AllyFactionId;
export type HeroStatKey = 'str' | 'vit' | 'int' | 'wis' | 'luk';

export const HERO_STAT_META: Readonly<
  Record<
    HeroStatKey,
    {
      readonly key: HeroStatKey;
      readonly code: string;
      readonly name: string;
      readonly glyph: string;
      readonly color: string;
      readonly taskTypeLabel: string;
      readonly taskSourceHint: string;
    }
  >
> = {
  str: {
    key: 'str',
    code: 'STR',
    name: '力量',
    glyph: '⚔️',
    color: '#dc2626',
    taskTypeLabel: '力量型任務',
    taskSourceHint: '完成【力量型任務】（核心攻堅與高強度特急件）提升',
  },
  vit: {
    key: 'vit',
    code: 'VIT',
    name: '體力',
    glyph: '🛡️',
    color: '#059669',
    taskTypeLabel: '體力型任務',
    taskSourceHint: '完成【體力型任務】、習慣打卡或兌現奉獻契約提升',
  },
  int: {
    key: 'int',
    code: 'INT',
    name: '智力',
    glyph: '🧠',
    color: '#2563eb',
    taskTypeLabel: '智力型任務',
    taskSourceHint: '完成【智力型任務】、撰寫萬能筆記 OmniNote 或知識煉金提升',
  },
  wis: {
    key: 'wis',
    code: 'WIS',
    name: '智慧',
    glyph: '🔮',
    color: '#7c3aed',
    taskTypeLabel: '智慧型任務',
    taskSourceHint: '完成【智慧型任務】、番茄專注遠征或封存主堡日誌提升',
  },
  luk: {
    key: 'luk',
    code: 'LUK',
    name: '幸運',
    glyph: '🍀',
    color: '#d97706',
    taskTypeLabel: '幸運型任務',
    taskSourceHint: '完成【幸運型任務】、每日燈塔校準、異界符文集成或微儀式抽牌提升',
  },
};

export interface GreatRealmDef {
  readonly id: GreatRealmId;
  readonly name: string;
  readonly subtitle: string;
  readonly glyph: string;
  readonly accentHex: string;
  readonly factions: readonly HeroFactionId[];
}

export const GREAT_REALMS: readonly GreatRealmDef[] = [
  {
    id: 'olympus',
    name: '奧林匹斯神域',
    subtitle: '光輝陣營（荷米斯）× 秩序陣營（雅典娜）',
    glyph: '🏛️',
    accentHex: '#00a8c6',
    factions: ['radiant', 'order'],
  },
  {
    id: 'valhalla',
    name: '瓦爾哈拉神域',
    subtitle: '雷霆陣營（機甲索爾・重裝突擊）',
    glyph: '❄️',
    accentHex: '#dc2626',
    factions: ['valhalla'],
  },
  {
    id: 'heliopolis',
    name: '赫利奧波利斯神域',
    subtitle: '星辰古國・太陽船陣營（量子拉・領航／終結）',
    glyph: '🏜️',
    accentHex: '#d97706',
    factions: ['star_kingdom'],
  },
  {
    id: 'takamagahara',
    name: '高天原神域',
    subtitle: '日輪陣營（天照大御神・光輝統帥）',
    glyph: '⛩️',
    accentHex: '#b91c1c',
    factions: ['takamagahara'],
  },
];

export interface StarPassiveEffect {
  readonly xpBonusPct?: number; // 任務/行動 XP 百分比加成
  readonly crystalRegenPct?: number; // 元素水晶回復加速百分比
  readonly manaCostReduction?: number; // 精靈技能法力減耗（固定點數）
  readonly shardBonusPct?: number; // 原初碎片與元素碎片額外產出 %
  readonly starShardBonusPct?: number; // 星盤碎片額外產出 %
  readonly focusXpPct?: number; // 番茄鐘／習慣專注 XP 加成 %
  readonly encounterBonusXp?: number; // 遭遇戰開場附帶額外 XP
  readonly startArmorShred?: number; // 遭遇戰開場自動削弱敵牌護甲層數
  readonly startFocusShield?: boolean; // 遭遇戰開場自動展開專注護盾
  readonly crystalDiscount?: number; // 出牌／召喚額外減少水晶消耗
}

export interface StarActiveEffect {
  readonly manaCost: number;
  readonly breakCount: number; // 擊破敵方阻礙牌數（99=清全場）
  readonly bonusXp?: number;
  readonly shatterArmor?: boolean;
  readonly focusShield?: boolean;
  readonly crystalGain?: number;
  readonly drawHand?: boolean;
  readonly starlightGain?: number;
  readonly soulGain?: number;
  readonly unseal?: boolean;
  readonly quickDraw?: boolean;
  readonly overdrive15x?: boolean;
  readonly extraShards?: number;
  readonly extraStarShards?: number;
}

export interface HeroStarNodeDef {
  readonly id: string; // e.g. 'radiant-b1-n1'
  readonly factionId: HeroFactionId;
  readonly branchIndex: 1 | 2 | 3;
  readonly nodeIndex: number; // 1..20
  readonly requiredDevotionTier: 1 | 2 | 3 | 4; // 1:1-5, 2:6-10, 3:11-15, 4:16-20
  readonly requiredStatKey: HeroStatKey; // 依完成任務種類所對應的主角素質門檻
  readonly requiredStatValue: number; // 解鎖此節點需達成之主角素質值
  readonly kind: 'passive' | 'active';
  readonly name: string;
  readonly glyph: string;
  readonly unlockCostStarShards: number;
  readonly requiresNodeId?: string;
  readonly desc: string;
  readonly passive?: StarPassiveEffect;
  readonly active?: StarActiveEffect;
  /** 單系深潛 20 節點 SVG 座標 (viewBox 0 0 360 220) */
  readonly x: number;
  readonly y: number;
  /** 全景 60 技能羅盤 SVG 座標 (viewBox 0 0 360 260) */
  readonly overviewX: number;
  readonly overviewY: number;
}

export interface HeroStarBranchDef {
  readonly index: 1 | 2 | 3;
  readonly id: string;
  readonly name: string;
  readonly glyph: string;
  readonly accentHex: string;
  readonly themeDesc: string;
  readonly nodes: readonly HeroStarNodeDef[]; // 精準 20 技能
}

export interface HeroFactionDef {
  readonly id: HeroFactionId;
  readonly heroCode: string; // HERO-01 / HERO-02 / HERO-14 / HERO-09 / HERO-15
  readonly shortName: string; // 荷米斯 / 雅典娜 / 機甲索爾 / 量子拉 / 天照大御神
  readonly sealChar: string; // 正典英雄陣營徽記單字：光 / 序 / 雷 / 陽 / 輪
  readonly sealShape: 'arch' | 'square' | 'diamond' | 'circle' | 'shield' | 'hex'; // 正典六種徽記框形
  readonly framePattern: 'radiant' | 'grid' | 'diagonal' | 'dots' | 'waves'; // 正典紋樣語言
  readonly framePrimaryHex: string; // 正典倉庫實作主色 hex
  readonly frameBg: string; // 英雄陣營框紋理漸層背景
  readonly frameBorder: string; // 英雄陣營框邊框色
  readonly sealBg: string; // 徽記底色（正典統一象牙 #F7F0DC）
  readonly englishTitle: string;
  readonly roleTag: string; // 主角／信使 · 防禦反擊 · 重裝突擊 · 領航／終結 · 光輝統帥
  readonly cardStats: string; // 費 3・攻 3・血 3
  readonly realmId: GreatRealmId;
  readonly realmName: string;
  readonly factionName: string;
  readonly bannerName: string;
  readonly heroName: string;
  readonly heroTitle: string;
  readonly cardCode: string;
  readonly relicToken: string;
  readonly glyph: string;
  readonly accentHex: string;
  readonly isPlayerMain: boolean;
  readonly bloodOathCost: number; // 締結血誓所需萬能元素碎片（荷米斯為 0）
  readonly storyAct: string;
  readonly storyQuote: string;
  readonly innatePassiveTitle: string;
  readonly innatePassiveDesc: string;
  readonly branches: readonly [HeroStarBranchDef, HeroStarBranchDef, HeroStarBranchDef]; // 三系，各 20 技能 = 60 技能
  readonly allNodes: readonly HeroStarNodeDef[]; // 固定 length === 60
}

export const DEVOTION_TIER_COSTS: readonly {
  readonly tier: 1 | 2 | 3 | 4;
  readonly name: string;
  readonly unlockMaxNode: number;
  readonly offerCostElementShards: number;
  readonly rewardStarShards: number;
  readonly rewardGennieXp: number;
}[] = [
  { tier: 1, name: '初啟星座（1–5 階）', unlockMaxNode: 5, offerCostElementShards: 0, rewardStarShards: 0, rewardGennieXp: 0 },
  { tier: 2, name: '昇華星軌（6–10 階）', unlockMaxNode: 10, offerCostElementShards: 20, rewardStarShards: 12, rewardGennieXp: 25 },
  { tier: 3, name: '神域星環（11–15 階）', unlockMaxNode: 15, offerCostElementShards: 40, rewardStarShards: 20, rewardGennieXp: 40 },
  { tier: 4, name: '創世星穹（16–20 階全開）', unlockMaxNode: 20, offerCostElementShards: 65, rewardStarShards: 32, rewardGennieXp: 65 },
];

export const DEFAULT_UNLOCKED_HERO_STAR_NODES: readonly string[] = ['radiant-b1-n1'];

interface BranchBlueprint {
  readonly name: string;
  readonly glyph: string;
  readonly accentHex: string;
  readonly themeDesc: string;
  /** 5 個主動技能（節點 1, 5, 10, 15, 20） */
  readonly actives: readonly [
    { readonly name: string; readonly glyph: string; readonly desc: string; readonly active: StarActiveEffect },
    { readonly name: string; readonly glyph: string; readonly desc: string; readonly active: StarActiveEffect },
    { readonly name: string; readonly glyph: string; readonly desc: string; readonly active: StarActiveEffect },
    { readonly name: string; readonly glyph: string; readonly desc: string; readonly active: StarActiveEffect },
    { readonly name: string; readonly glyph: string; readonly desc: string; readonly active: StarActiveEffect },
  ];
  /** 15 個被動名稱前綴與屬性模板 */
  readonly passiveTitles: readonly string[];
  readonly passiveFocus: 'xp' | 'crystal' | 'mana' | 'shard' | 'focus' | 'combat';
}

function getTierForNode(nodeIndex: number): 1 | 2 | 3 | 4 {
  if (nodeIndex <= 5) return 1;
  if (nodeIndex <= 10) return 2;
  if (nodeIndex <= 15) return 3;
  return 4;
}

function getStarShardCost(nodeIndex: number, isActive: boolean): number {
  const tier = getTierForNode(nodeIndex);
  const base = tier === 1 ? 4 : tier === 2 ? 7 : tier === 3 ? 11 : 16;
  return isActive ? base + 2 : base;
}

function computeSingleBranchCoords(nodeIndex: number): { x: number; y: number } {
  // 4 排 × 5 顆星 S 型蛇行星座（viewBox 360×220），每顆間距寬敞不重疊
  const idx0 = nodeIndex - 1; // 0..19
  const row = Math.floor(idx0 / 5); // 0..3
  const rawCol = idx0 % 5; // 0..4
  const col = row % 2 === 0 ? rawCol : 4 - rawCol;
  const x = 44 + col * 68;
  const y = 32 + row * 50 + (col % 2 === 1 ? -6 : 6);
  return { x, y };
}

function computeOverviewCoords(branchIndex: 1 | 2 | 3, nodeIndex: number): { overviewX: number; overviewY: number } {
  // 三道 120° 銀河旋臂，中心 (180, 130)
  const baseAngleDeg = (branchIndex - 1) * 120 - 90;
  const progress = (nodeIndex - 1) / 19; // 0..1
  const radius = 26 + progress * 92;
  const swirlDeg = progress * 56;
  const rad = ((baseAngleDeg + swirlDeg) * Math.PI) / 180;
  return {
    overviewX: Math.round((180 + Math.cos(rad) * radius) * 10) / 10,
    overviewY: Math.round((130 + Math.sin(rad) * radius) * 10) / 10,
  };
}

function buildPassiveForStep(
  focus: BranchBlueprint['passiveFocus'],
  tier: 1 | 2 | 3 | 4,
  stepInTier: number
): { passive: StarPassiveEffect; desc: string } {
  const scale = tier; // 1..4
  switch (focus) {
    case 'xp':
      if (stepInTier === 0) {
        const v = 2 + scale;
        return { passive: { xpBonusPct: v }, desc: `所有任務與行動經驗值永久 +${v}%` };
      }
      if (stepInTier === 1) {
        const v = 4 * scale;
        return { passive: { encounterBonusXp: v }, desc: `進入任務遭遇戰時自動獲得 +${v} XP 先攻加成` };
      }
      if (stepInTier === 2) {
        const v = 3 + scale * 2;
        return { passive: { shardBonusPct: v }, desc: `經驗成長獲得的碎片與萬能元素碎片 +${v}%` };
      }
      return { passive: { xpBonusPct: 3 + scale, starShardBonusPct: 4 * scale }, desc: `經驗 +${3 + scale}%，且星盤碎片掉落 +${4 * scale}%` };
    case 'crystal':
      if (stepInTier === 0) {
        const v = 4 + scale * 2;
        return { passive: { crystalRegenPct: v }, desc: `元素水晶自然與在線回復效率 +${v}%` };
      }
      if (stepInTier === 1) {
        const v = 4 + scale * 2;
        return { passive: { starShardBonusPct: v }, desc: `遊戲中獲得星盤碎片產量 +${v}%` };
      }
      if (stepInTier === 2) {
        const v = 3 + scale * 2;
        return { passive: { shardBonusPct: v }, desc: `萬能元素碎片與原初碎片收益 +${v}%` };
      }
      return {
        passive: { crystalDiscount: tier >= 3 ? 1 : 0, xpBonusPct: 2 + scale },
        desc: tier >= 3 ? `出牌與召喚額外 -1 💎 水晶消耗，且 XP +${2 + scale}%` : `元素共鳴強化，全行動 XP +${2 + scale}%`,
      };
    case 'mana':
      if (stepInTier === 0) {
        const v = tier >= 2 ? 1 : 0;
        return {
          passive: { manaCostReduction: v, focusXpPct: 3 + scale * 2 },
          desc: v > 0 ? `精靈施放主動技耗法力 -1 🔷，專注 XP +${3 + scale * 2}%` : `專注與番茄鐘 XP 永久 +${3 + scale * 2}%`,
        };
      }
      if (stepInTier === 1) {
        const v = 4 + scale * 2;
        return { passive: { crystalRegenPct: v }, desc: `雙能量湧流共鳴：回復速度 +${v}%` };
      }
      if (stepInTier === 2) {
        const v = 4 + scale * 2;
        return { passive: { focusXpPct: v }, desc: `番茄鐘、習慣與休憩儀式獎勵 +${v}%` };
      }
      return {
        passive: { startFocusShield: tier >= 2, starShardBonusPct: 4 * scale },
        desc: tier >= 2 ? `遭遇戰開場自動展開專注護盾，星盤碎片 +${4 * scale}%` : `星盤碎片產量 +${4 * scale}%`,
      };
    case 'shard':
      if (stepInTier === 0) {
        const v = 4 + scale * 2;
        return { passive: { shardBonusPct: v }, desc: `萬能元素碎片與原初碎片獲得量 +${v}%` };
      }
      if (stepInTier === 1) {
        const v = 5 + scale * 2;
        return { passive: { starShardBonusPct: v }, desc: `星盤碎片掉落與供養額外增產 +${v}%` };
      }
      if (stepInTier === 2) {
        const v = 2 + scale;
        return { passive: { xpBonusPct: v }, desc: `智庫、筆記與任務簽收 XP 永久 +${v}%` };
      }
      return { passive: { encounterBonusXp: 5 * scale, shardBonusPct: 3 * scale }, desc: `遭遇戰額外 +${5 * scale} XP 且碎片 +${3 * scale}%` };
    case 'focus':
      if (stepInTier === 0) {
        const v = 4 + scale * 2;
        return { passive: { focusXpPct: v }, desc: `番茄鐘與習慣打卡 XP 永久 +${v}%` };
      }
      if (stepInTier === 1) {
        return {
          passive: { startFocusShield: true, encounterBonusXp: 3 * scale },
          desc: `遭遇戰開場自動附帶防打斷專注護盾，並額外 +${3 * scale} XP`,
        };
      }
      if (stepInTier === 2) {
        const v = 3 + scale * 2;
        return { passive: { xpBonusPct: v }, desc: `全行動經驗值成長永久 +${v}%` };
      }
      return { passive: { manaCostReduction: tier >= 3 ? 1 : 0, starShardBonusPct: 4 * scale }, desc: tier >= 3 ? `精靈法力減耗 -1 🔷，星盤碎片 +${4 * scale}%` : `星盤碎片獲得 +${4 * scale}%` };
    case 'combat':
    default:
      if (stepInTier === 0) {
        return { passive: { startArmorShred: 1, encounterBonusXp: 4 * scale }, desc: `遭遇戰開場自動削弱敵牌 1 層護甲，並 +${4 * scale} XP` };
      }
      if (stepInTier === 1) {
        const v = 3 + scale;
        return { passive: { xpBonusPct: v }, desc: `高強度任務與遭遇戰 XP 永久 +${v}%` };
      }
      if (stepInTier === 2) {
        const v = 4 + scale * 2;
        return { passive: { shardBonusPct: v }, desc: `破局戰利品與萬能元素碎片 +${v}%` };
      }
      return { passive: { startArmorShred: 1, starShardBonusPct: 4 * scale }, desc: `進場破甲 +1 層，且星盤碎片掉落 +${4 * scale}%` };
  }
}

function getStatKeyForBranch(factionId: HeroFactionId, branchIndex: 1 | 2 | 3): HeroStatKey {
  if (factionId === 'radiant') {
    // 荷米斯本命：特派疾風(STR) / 封緘解碼(WIS) / 元鑰創世(LUK)
    return branchIndex === 1 ? 'str' : branchIndex === 2 ? 'wis' : 'luk';
  }
  if (factionId === 'order') {
    // 雅典娜：埃癸斯神盾(VIT) / 智略律法(INT) / 光速合體(STR)
    return branchIndex === 1 ? 'vit' : branchIndex === 2 ? 'int' : 'str';
  }
  if (factionId === 'valhalla') {
    // 機甲索爾：過載雷錘(STR) / 鋼鐵要塞(VIT) / 彩虹橋空降(LUK)
    return branchIndex === 1 ? 'str' : branchIndex === 2 ? 'vit' : 'luk';
  }
  if (factionId === 'star_kingdom') {
    // 量子拉：太陽船領航(LUK) / 黃金方尖碑(INT) / 瑪阿特天秤(WIS)
    return branchIndex === 1 ? 'luk' : branchIndex === 2 ? 'int' : 'wis';
  }
  // 高天原・天照大御神：八咫鏡反射(WIS) / 千本鳥居心流(VIT) / 天岩戶日輪(STR)
  return branchIndex === 1 ? 'wis' : branchIndex === 2 ? 'vit' : 'str';
}

function getRequiredStatValue(nodeIndex: number): number {
  if (nodeIndex <= 2) return 10; // 起始素質即可點亮（即時正回饋）
  if (nodeIndex <= 5) return 11; // 完成 1 件對應種類任務即達標
  if (nodeIndex <= 10) return 13;
  if (nodeIndex <= 15) return 16;
  return 20;
}

function buildBranchNodes(
  factionId: HeroFactionId,
  branchIndex: 1 | 2 | 3,
  bp: BranchBlueprint
): readonly HeroStarNodeDef[] {
  const activePositions = [1, 5, 10, 15, 20];
  const statKey = getStatKeyForBranch(factionId, branchIndex);
  const nodes: HeroStarNodeDef[] = [];
  let passiveIdx = 0;

  for (let nodeIndex = 1; nodeIndex <= 20; nodeIndex++) {
    const id = `${factionId}-b${branchIndex}-n${nodeIndex}`;
    const requiresNodeId = nodeIndex > 1 ? `${factionId}-b${branchIndex}-n${nodeIndex - 1}` : undefined;
    const tier = getTierForNode(nodeIndex);
    const reqStatVal = getRequiredStatValue(nodeIndex);
    const activeSlot = activePositions.indexOf(nodeIndex);
    const { x, y } = computeSingleBranchCoords(nodeIndex);
    const { overviewX, overviewY } = computeOverviewCoords(branchIndex, nodeIndex);

    if (activeSlot >= 0) {
      const act = bp.actives[activeSlot]!;
      nodes.push({
        id,
        factionId,
        branchIndex,
        nodeIndex,
        requiredDevotionTier: tier,
        requiredStatKey: statKey,
        requiredStatValue: reqStatVal,
        kind: 'active',
        name: act.name,
        glyph: act.glyph,
        unlockCostStarShards: getStarShardCost(nodeIndex, true),
        requiresNodeId,
        desc: act.desc,
        active: act.active,
        x,
        y,
        overviewX,
        overviewY,
      });
    } else {
      const stepInTier = passiveIdx % 4;
      const pName = bp.passiveTitles[passiveIdx % bp.passiveTitles.length]!;
      const built = buildPassiveForStep(bp.passiveFocus, tier, stepInTier);
      passiveIdx += 1;
      nodes.push({
        id,
        factionId,
        branchIndex,
        nodeIndex,
        requiredDevotionTier: tier,
        requiredStatKey: statKey,
        requiredStatValue: reqStatVal,
        kind: 'passive',
        name: pName,
        glyph: '✦',
        unlockCostStarShards: getStarShardCost(nodeIndex, false),
        requiresNodeId,
        desc: built.desc,
        passive: built.passive,
        x,
        y,
        overviewX,
        overviewY,
      });
    }
  }
  return nodes;
}

function makeFaction(
  meta: Omit<HeroFactionDef, 'branches' | 'allNodes'>,
  branchSpecs: readonly [BranchBlueprint, BranchBlueprint, BranchBlueprint]
): HeroFactionDef {
  const b1Nodes = buildBranchNodes(meta.id, 1, branchSpecs[0]);
  const b2Nodes = buildBranchNodes(meta.id, 2, branchSpecs[1]);
  const b3Nodes = buildBranchNodes(meta.id, 3, branchSpecs[2]);

  const branches: [HeroStarBranchDef, HeroStarBranchDef, HeroStarBranchDef] = [
    {
      index: 1,
      id: `${meta.id}-b1`,
      name: branchSpecs[0].name,
      glyph: branchSpecs[0].glyph,
      accentHex: branchSpecs[0].accentHex,
      themeDesc: branchSpecs[0].themeDesc,
      nodes: b1Nodes,
    },
    {
      index: 2,
      id: `${meta.id}-b2`,
      name: branchSpecs[1].name,
      glyph: branchSpecs[1].glyph,
      accentHex: branchSpecs[1].accentHex,
      themeDesc: branchSpecs[1].themeDesc,
      nodes: b2Nodes,
    },
    {
      index: 3,
      id: `${meta.id}-b3`,
      name: branchSpecs[2].name,
      glyph: branchSpecs[2].glyph,
      accentHex: branchSpecs[2].accentHex,
      themeDesc: branchSpecs[2].themeDesc,
      nodes: b3Nodes,
    },
  ];

  return {
    ...meta,
    branches,
    allNodes: [...b1Nodes, ...b2Nodes, ...b3Nodes],
  };
}

export const HERO_FACTIONS: readonly HeroFactionDef[] = [
  // ==========================================================================
  // 1. 玩家固定扮演本尊：奧林匹斯神域・光輝英雄陣營 — 標準特派・荷米斯
  // ==========================================================================
  makeFaction(
    {
      id: 'radiant',
      heroCode: 'HERO-01',
      shortName: '荷米斯',
      sealChar: '光',
      sealShape: 'arch',
      framePattern: 'radiant',
      framePrimaryHex: '#c9a227',
      frameBg: 'repeating-conic-gradient(from 0deg at 50% 0%,rgba(245,236,215,0.12) 0deg 10deg,transparent 10deg 22deg),linear-gradient(135deg,#5a430c 0%,#8f6b18 55%,#c9a227 100%)',
      frameBorder: '#c9a227',
      sealBg: '#F7F0DC',
      englishTitle: 'Hermes, OmniAgent',
      roleTag: '主角／信使',
      cardStats: '費 3・攻 3・血 3',
      realmId: 'olympus',
      realmName: '奧林匹斯神域',
      factionName: '光輝陣營（本命）',
      bannerName: '雙蛇光輝特派旗',
      heroName: '荷米斯・萬能代理',
      heroTitle: '玩家固定本尊・標準特派荷米斯',
      cardCode: 'DC01-001',
      relicToken: '羽翼刺針手杖',
      glyph: '🗝️',
      accentHex: '#00a8c6',
      isPlayerMain: true,
      bloodOathCost: 0,
      storyAct: '序章・雨夜封緘與第三回合覺醒',
      storyQuote: '「維度之間沒有郵局，只有準時送達！」',
      innatePassiveTitle: '萬能元鑰本尊共鳴',
      innatePassiveDesc: '光輝陣營 60 技能星盤能力永久駐留於玩家身上，並與血誓盟軍主神星盤雙重疊加！',
    },
    [
      {
        name: '特派疾風系',
        glyph: '⚡',
        accentHex: '#00a8c6',
        themeDesc: '速攻破局、經驗成長加速與水晶靈活調度',
        passiveFocus: 'xp',
        passiveTitles: [
          '白金風衣流線', '碧藍光弧加速', '早班電車準點', '雙蛇權杖韻律',
          '特快先攻步法', '光速派件動能', '跨區通行密令', '羽翼微風共鳴',
          '零延遲簽收術', '白金雙蛇推進', '高空滑翔航道', '超音速派送網',
          '全區特派直達', '光弧連鎖殘影', '極速信使榮耀',
        ],
        actives: [
          { name: '維度光速派送', glyph: '⚡', desc: '擊破 1 張敵方阻礙牌，並為本場任務額外附加 +15 XP。', active: { manaCost: 15, breakCount: 1, bonusXp: 15 } },
          { name: '白金碧藍突刺', glyph: '💠', desc: '擊破 1 張敵牌、粉碎全場護甲並回充 +6 💎 元素水晶。', active: { manaCost: 20, breakCount: 1, shatterArmor: true, crystalGain: 6 } },
          { name: '雙蛇閃電連擊', glyph: '🌩️', desc: '一次擊破 2 張敵牌並補抽 1 張當日策略手牌！', active: { manaCost: 28, breakCount: 2, drawHand: true } },
          { name: '光速時空穿梭', glyph: '🚀', desc: '擊破 2 張敵牌、+30 XP 並回充 +10 💎 水晶。', active: { manaCost: 35, breakCount: 2, bonusXp: 30, crystalGain: 10 } },
          { name: '終極特派：準時送達', glyph: '👑', desc: '清場全部敵方阻礙牌，賦予 1.5× 獎勵並贈送 +8 星盤碎片！', active: { manaCost: 45, breakCount: 99, overdrive15x: true, extraStarShards: 8 } },
        ],
      },
      {
        name: '封緘解碼系',
        glyph: '🗡️',
        accentHex: '#475569',
        themeDesc: '零度潛行破甲、第三回合免疫解緘與反拖延',
        passiveFocus: 'combat',
        passiveTitles: [
          '冷銀眼眸洞察', '零度真空潛行', '封緘裂縫解析', '純銀刺針微調',
          '靜音潛入步態', '遞減協議優化', '無聲簽收軌跡', '破甲頻率校準',
          '暗網藤蔓剪除', '第三回合倒數', '深淵干擾過濾', '銀羽貫穿力場',
          '零摩擦啟動法', '封鎖線徹底瓦解', '絕對免疫底層碼',
        ],
        actives: [
          { name: '純銀刺針破緘', glyph: '🗡️', desc: '擊破 1 張敵牌並解除本任務所有延期封緘，獲得免疫。', active: { manaCost: 15, breakCount: 1, unseal: true } },
          { name: '零度潛行貫穿', glyph: '❄️', desc: '粉碎全場重甲並擊破 1 張敵牌，展開專注護盾。', active: { manaCost: 22, breakCount: 1, shatterArmor: true, focusShield: true } },
          { name: '第三回合：封緘解除', glyph: '🔓', desc: '一口氣擊破 2 張阻礙牌、解除封緘並獲 +1 ◈ 魂能！', active: { manaCost: 28, breakCount: 2, unseal: true, soulGain: 1 } },
          { name: '銀羽幻影雙斬', glyph: '⚔️', desc: '擊破 3 張敵牌並開啟 120 秒極速拔刀儀！', active: { manaCost: 36, breakCount: 3, quickDraw: true } },
          { name: '零號協議：無聲簽收', glyph: '🗝️', desc: '無視全部護甲清場敵牌，+40 XP 與 +2 ✦ 星輝！', active: { manaCost: 45, breakCount: 99, bonusXp: 40, starlightGain: 2 } },
        ],
      },
      {
        name: '元鑰創世系',
        glyph: '🌟',
        accentHex: '#b45309',
        themeDesc: '元素水晶增產、碎片豐收與四神域同調核心',
        passiveFocus: 'crystal',
        passiveTitles: [
          '元鑰微光覺醒', '原初碎片萃取', '神官流金銘文', '星盤共振頻譜',
          '四維同調節拍', '萬能元素匯聚', '公開宣讀結算', '時空錨點校正',
          '母牌能量回流', '星輝結晶轉換', '維度橋樑擴容', '神域協定同步',
          '全維度使徒脈衝', '破曉穹頂光柱', '創世中樞共鳴',
        ],
        actives: [
          { name: '元鑰微光湧流', glyph: '💎', desc: '擊破 1 張敵牌並立刻湧現 +10 💎 元素水晶。', active: { manaCost: 15, breakCount: 1, crystalGain: 10 } },
          { name: '耀金神官宣讀', glyph: '📜', desc: '擊破 1 張敵牌、獲得 +1 ✦ 星輝與 +15 ✦ 碎片。', active: { manaCost: 22, breakCount: 1, starlightGain: 1, extraShards: 15 } },
          { name: '四神域協定召喚', glyph: '🌌', desc: '擊破 2 張敵牌、補抽手牌並獲 +5 🌠 星盤碎片。', active: { manaCost: 30, breakCount: 2, drawHand: true, extraStarShards: 5 } },
          { name: '全維度使徒降臨', glyph: '✨', desc: '擊破 3 張敵牌並回充 +14 💎 元素水晶！', active: { manaCost: 36, breakCount: 3, crystalGain: 14 } },
          { name: 'OMNI-CORE-01 終極貫入', glyph: '🌟', desc: '定格克洛諾斯時間沙漏清光全場，1.5× 獎勵＋+12 💎＋+10 星盤碎片！', active: { manaCost: 45, breakCount: 99, overdrive15x: true, crystalGain: 12, extraStarShards: 10 } },
        ],
      },
    ]
  ),

  // ==========================================================================
  // 2. 盟軍陣營旗 #1：奧林匹斯神域・秩序英雄陣營 — 智略神盾・雅典娜
  // ==========================================================================
  makeFaction(
    {
      id: 'order',
      heroCode: 'HERO-02',
      shortName: '雅典娜',
      sealChar: '序',
      sealShape: 'square',
      framePattern: 'grid',
      framePrimaryHex: '#1e3a8a',
      frameBg: 'repeating-linear-gradient(0deg,rgba(245,236,215,0.12) 0 1px,transparent 1px 10px),repeating-linear-gradient(90deg,rgba(245,236,215,0.12) 0 1px,transparent 1px 10px),linear-gradient(135deg,#0f1f4d 0%,#1e3a8a 100%)',
      frameBorder: '#1e3a8a',
      sealBg: '#F7F0DC',
      englishTitle: 'Athena, Aegis Tactician',
      roleTag: '防禦反擊',
      cardStats: '費 5・攻 2・血 8',
      realmId: 'olympus',
      realmName: '奧林匹斯神域',
      factionName: '秩序陣營',
      bannerName: '雅典娜秩序神盾旗',
      heroName: '智略神盾・雅典娜',
      heroTitle: '奧林匹斯秩序盟軍主神・防禦反擊',
      cardCode: 'DC01-011',
      relicToken: '埃癸斯神盾',
      glyph: '🦉',
      accentHex: '#1e3a8a',
      isPlayerMain: false,
      bloodOathCost: 15,
      storyAct: '第一幕・奧林匹斯鐵壁特快（荷米斯＋雅典娜）',
      storyQuote: '「六角力場展開的瞬間，任何混亂都無法穿透秩序防線。」',
      innatePassiveTitle: '秩序防線・鐵壁特快',
      innatePassiveDesc: '萬能精靈化身雅典娜時，R1 前排主戰簽收額外 +15% XP，且星盤所有秩序防禦與智略被動直接疊加至荷米斯！',
    },
    [
      {
        name: '埃癸斯神盾系',
        glyph: '🛡️',
        accentHex: '#1e3a8a',
        themeDesc: '專注力場護盾、零干擾防線與習慣穩定守護',
        passiveFocus: 'focus',
        passiveTitles: [
          '六角全息微盾', '秩序防線部署', '深藍軍禮護佑', '橄欖枝凝神術',
          '抗干擾濾波罩', '絕對防線力場', '專注壁壘強化', '零失誤紀律律法',
          '銀灰秩序脈衝', '堅不可摧護甲', '精神靜域守護', '全息偏折光幕',
          '神盾反震波紋', '鐵壁心流屏障', '奧林匹斯永恆盾',
        ],
        actives: [
          { name: '六角埃癸斯展開', glyph: '🛡️', desc: '擊破 1 張敵牌並立即展開防打斷專注護盾。', active: { manaCost: 15, breakCount: 1, focusShield: true } },
          { name: '絕對防線震盪', glyph: '🔷', desc: '粉碎全場重甲、擊破 1 張敵牌並 +20 XP。', active: { manaCost: 22, breakCount: 1, shatterArmor: true, bonusXp: 20 } },
          { name: '秩序壁壘反衝', glyph: '🏰', desc: '擊破 2 張敵牌、展開護盾並解除所有任務封緘！', active: { manaCost: 28, breakCount: 2, focusShield: true, unseal: true } },
          { name: '神盾全域淨化', glyph: '💎', desc: '擊破 3 張敵牌並回充 +10 💎 水晶。', active: { manaCost: 36, breakCount: 3, crystalGain: 10 } },
          { name: '絕對防線・智慧女神降臨', glyph: '👑', desc: '清場全部敵牌、展開永恆護盾並賦予 1.5× 獎勵！', active: { manaCost: 45, breakCount: 99, focusShield: true, overdrive15x: true } },
        ],
      },
      {
        name: '智略律法系',
        glyph: '🦉',
        accentHex: '#0369a1',
        themeDesc: '機械貓頭鷹偵察、萬能筆記智庫與碎片增產',
        passiveFocus: 'shard',
        passiveTitles: [
          '帕拉斯鷹眼掃描', '單片眼鏡戰術 HUD', '牌庫頂預判演算法', '拆解大任務藍圖',
          '秩序檔案歸檔術', '知識網路拓樸', '理性決策矩陣', '完美主義破除律',
          '智略碎片精煉', '策略成本精算', '多維情報匯整', '智慧星圖測繪',
          '聖殿法典索引', '全域最優路徑', '全知秩序中樞',
        ],
        actives: [
          { name: '帕拉斯鷹眼洞察', glyph: '🦉', desc: '擊破 1 張敵牌，並免費補抽 1 張策略破局手牌！', active: { manaCost: 15, breakCount: 1, drawHand: true } },
          { name: '智略拆解協議', glyph: '📐', desc: '擊破 1 張敵牌並額外獲得 +15 ✦ 碎片與 +4 星盤碎片。', active: { manaCost: 22, breakCount: 1, extraShards: 15, extraStarShards: 4 } },
          { name: '戰術預判雙破', glyph: '🎯', desc: '精準擊破 2 張敵牌並賦予 +25 XP。', active: { manaCost: 28, breakCount: 2, bonusXp: 25 } },
          { name: '神殿法典裁決', glyph: '⚖️', desc: '擊破 3 張敵牌並獲得 +1 ✦ 星輝與 +6 星盤碎片。', active: { manaCost: 35, breakCount: 3, starlightGain: 1, extraStarShards: 6 } },
          { name: '絕對秩序天秤', glyph: '🌟', desc: '清場所有阻礙牌並贈送 +25 ✦ 碎片＋+10 星盤碎片！', active: { manaCost: 44, breakCount: 99, extraShards: 25, extraStarShards: 10 } },
        ],
      },
      {
        name: '光速合體系',
        glyph: '⚡',
        accentHex: '#0284c7',
        themeDesc: '荷米斯＆雅典娜雙神連攜、經驗倍率與協同破局',
        passiveFocus: 'xp',
        passiveTitles: [
          '鐵壁特快默契', '雙神頻率校準', '光盾協同加速', '相鄰免疫守護',
          '荷雅連攜推進', '高階任務指揮官', '雙軌動能放大', '藍白光翼共振',
          '無縫支援接力', '奧林匹斯聯軍號', '合體能源導管', '秩序光速通道',
          '神王級戰略增幅', '神域協同巔峰', '光速神盾永恆誓',
        ],
        actives: [
          { name: '鐵壁特快突擊', glyph: '⚡', desc: '與荷米斯協同擊破 1 張敵牌，+20 XP！', active: { manaCost: 16, breakCount: 1, bonusXp: 20 } },
          { name: '雙神光弧共鳴', glyph: '✨', desc: '擊破 2 張敵牌並回充 +8 💎 水晶。', active: { manaCost: 24, breakCount: 2, crystalGain: 8 } },
          { name: '荷雅協同破陣', glyph: '💠', desc: '擊破 2 張敵牌、粉碎護甲並 +30 XP。', active: { manaCost: 30, breakCount: 2, shatterArmor: true, bonusXp: 30 } },
          { name: '神盾光速連斬', glyph: '🌩️', desc: '擊破 3 張敵牌並獲得 +2 ✦ 星輝！', active: { manaCost: 36, breakCount: 3, starlightGain: 2 } },
          { name: '合體奧義：光速神盾', glyph: '👑', desc: '赫爾墨斯＆雅典娜雙神合體清全場，1.5× 獎勵＋+35 XP！', active: { manaCost: 45, breakCount: 99, overdrive15x: true, bonusXp: 35 } },
        ],
      },
    ]
  ),

  // ==========================================================================
  // 3. 盟軍陣營旗 #2：瓦爾哈拉神域・瓦爾哈拉重工陣營 — 雷霆重錘・機甲索爾
  // ==========================================================================
  makeFaction(
    {
      id: 'valhalla',
      heroCode: 'HERO-14',
      shortName: '機甲索爾',
      sealChar: '雷',
      sealShape: 'diamond',
      framePattern: 'diagonal',
      framePrimaryHex: '#2563eb',
      frameBg: 'repeating-linear-gradient(135deg,rgba(245,236,215,0.14) 0 2px,transparent 2px 11px),linear-gradient(135deg,#12337d 0%,#1d4ed8 55%,#2563eb 100%)',
      frameBorder: '#2563eb',
      sealBg: '#F7F0DC',
      englishTitle: 'Mecha Thor, Thunder Hammer',
      roleTag: '重裝突擊',
      cardStats: '費 5・攻 6・血 5',
      realmId: 'valhalla',
      realmName: '瓦爾哈拉神域',
      factionName: '雷霆陣營',
      bannerName: '機甲索爾雷霆戰旗',
      heroName: '雷霆重錘・機甲索爾',
      heroTitle: '瓦爾哈拉雷霆盟軍主神・重裝突擊',
      cardCode: 'NS01-003',
      relicToken: '雷霆重錘',
      glyph: '🔨',
      accentHex: '#dc2626',
      isPlayerMain: false,
      bloodOathCost: 15,
      storyAct: '第二幕・瓦爾哈拉雷霆破冰（防寒裝荷米斯＋機甲索爾）',
      storyQuote: '「管它幾層重甲與世界樹病毒，一錘過載通通砸碎！」',
      innatePassiveTitle: '過載破壁・英靈攻堅',
      innatePassiveDesc: '萬能精靈化身機甲索爾時，高強度攻堅任務（≥75 XP）額外 +20% XP，星盤破甲與重工超載能力全數加成至荷米斯！',
    },
    [
      {
        name: '過載雷錘系',
        glyph: '🔨',
        accentHex: '#dc2626',
        themeDesc: '開場自動破甲、高壓雷霆擊破多張敵牌與史詩攻堅',
        passiveFocus: 'combat',
        passiveTitles: [
          '赤紅裝甲預熱', '等離子電弧充能', '重錘破冰衝擊', '厚重護甲貫穿',
          '高壓線圈過載', '雷霆震擊波紋', '暴風錘頭校準', '史詩 Boss 殺手',
          '藍白閃電噴口', '硬仗意志強化', '電磁破壁模組', '雷神之怒壓制',
          '重工破盾連打', '裂空電漿核心', '妙爾尼爾終極態',
        ],
        actives: [
          { name: '電弧重錘敲擊', glyph: '🔨', desc: '粉碎敵方護甲並擊破 1 張阻礙牌，+15 XP！', active: { manaCost: 15, breakCount: 1, shatterArmor: true, bonusXp: 15 } },
          { name: '雷霆過載連震', glyph: '⚡', desc: '一次擊破 2 張敵方阻礙牌並粉碎剩餘護甲！', active: { manaCost: 24, breakCount: 2, shatterArmor: true } },
          { name: '瓦爾哈拉破壁斬', glyph: '🪓', desc: '擊破 2 張敵牌、+30 XP 並獲得 +1 ◈ 魂能！', active: { manaCost: 30, breakCount: 2, bonusXp: 30, soulGain: 1 } },
          { name: '等離子雷暴轟鳴', glyph: '🌩️', desc: '雷霆暴擊一口氣擊碎 3 張敵方阻礙牌（含領主）！', active: { manaCost: 36, breakCount: 3, shatterArmor: true } },
          { name: '過載破壁態・雷神終審', glyph: '🔥', desc: '全場護甲與阻礙灰飛煙滅，1.5× 獎勵＋+2 ◈ 魂能！', active: { manaCost: 45, breakCount: 99, overdrive15x: true, soulGain: 2 } },
        ],
      },
      {
        name: '鋼鐵要塞系',
        glyph: '⚙️',
        accentHex: '#991b1b',
        themeDesc: '阿斯嘉特鋼鐵要塞能源、經驗成長與耐力強化',
        passiveFocus: 'xp',
        passiveTitles: [
          '外骨骼動力輔助', '鋼鐵爐心燃燒', '符文超載穩定器', '極地耐寒塗層',
          '英靈殿熱血激勵', '重工產能倍增', '戰損轉化經驗', '世界樹除毒協議',
          '鋼鐵神經反射', '高壓抗倦怠閥', '雙引擎並列輸出', '要塞能源超頻',
          '破陣榮耀勳章', '瓦爾哈拉不屈魂', '北境鋼鐵霸權',
        ],
        actives: [
          { name: '鋼鐵爐心點火', glyph: '🔥', desc: '擊破 1 張敵牌，並為本場任務額外注入 +25 XP！', active: { manaCost: 16, breakCount: 1, bonusXp: 25 } },
          { name: '符文超載爆發', glyph: '⚙️', desc: '擊破 1 張敵牌、回充 +10 💎 水晶並 +15 XP。', active: { manaCost: 22, breakCount: 1, crystalGain: 10, bonusXp: 15 } },
          { name: '英靈戰嚎共鳴', glyph: '🛡️', desc: '擊破 2 張敵牌、展開專注護盾並 +25 XP。', active: { manaCost: 28, breakCount: 2, focusShield: true, bonusXp: 25 } },
          { name: '世界樹淨化衝擊', glyph: '🌲', desc: '擊破 3 張敵牌並解除封緘、獲得 +1 ◈ 魂能！', active: { manaCost: 36, breakCount: 3, unseal: true, soulGain: 1 } },
          { name: '阿斯嘉特全火力解放', glyph: '💥', desc: '清場全部敵牌並額外附加 +50 XP 與 +20 ✦ 碎片！', active: { manaCost: 45, breakCount: 99, bonusXp: 50, extraShards: 20 } },
        ],
      },
      {
        name: '彩虹橋空降系',
        glyph: '🌈',
        accentHex: '#ea580c',
        themeDesc: '跨維度召喚降費、元素水晶湧流與速攻支援',
        passiveFocus: 'crystal',
        passiveTitles: [
          '彩虹橋能量引流', '跨界空降定位', '七彩晶體凝結', '極地特派補給箱',
          '空間折疊減耗', '召喚通道拓寬', '星輝虹橋折射', '次元燃料回收',
          '海姆達爾守望眼', '超頻水晶電池', '跨神域高速輸送', '虹光碎片共鳴',
          '雙界連動核心', '彩虹橋永久開放', '北境維度主導權',
        ],
        actives: [
          { name: '彩虹橋空降支援', glyph: '🌈', desc: '擊破 1 張敵牌，並立即湧現 +12 💎 元素水晶！', active: { manaCost: 15, breakCount: 1, crystalGain: 12 } },
          { name: '海姆達爾號角', glyph: '📯', desc: '擊破 1 張敵牌並免費補抽 1 張策略破局手牌。', active: { manaCost: 20, breakCount: 1, drawHand: true } },
          { name: '七彩光束貫穿', glyph: '🌠', desc: '擊破 2 張敵牌並獲得 +6 🌠 星盤碎片與 +8 💎 水晶。', active: { manaCost: 30, breakCount: 2, extraStarShards: 6, crystalGain: 8 } },
          { name: '女武神編隊突襲', glyph: '🪽', desc: '擊破 3 張敵牌並啟動 120 秒極速拔刀儀！', active: { manaCost: 36, breakCount: 3, quickDraw: true } },
          { name: '彩虹橋終極跨界轟擊', glyph: '👑', desc: '清場全部敵牌、1.5× 獎勵並回充 +18 💎 元素水晶！', active: { manaCost: 45, breakCount: 99, overdrive15x: true, crystalGain: 18 } },
        ],
      },
    ]
  ),

  // ==========================================================================
  // 4. 盟軍陣營旗 #3：赫利奧波利斯神域・星辰古國陣營 — 太陽船領航者・量子拉
  // ==========================================================================
  makeFaction(
    {
      id: 'star_kingdom',
      heroCode: 'HERO-09',
      shortName: '量子拉',
      sealChar: '陽',
      sealShape: 'diamond',
      framePattern: 'diagonal',
      framePrimaryHex: '#b45309',
      frameBg: 'repeating-linear-gradient(135deg,rgba(245,236,215,0.14) 0 2px,transparent 2px 11px),linear-gradient(135deg,#522404 0%,#8c3e07 55%,#b45309 100%)',
      frameBorder: '#b45309',
      sealBg: '#F7F0DC',
      englishTitle: 'Quantum Ra, Solar Barque Navigator',
      roleTag: '領航／終結',
      cardStats: '費 7・攻 6・血 7',
      realmId: 'heliopolis',
      realmName: '赫利奧波利斯神域',
      factionName: '太陽船陣營（星辰古國）',
      bannerName: '星辰古國太陽船旗',
      heroName: '太陽船領航者・量子拉',
      heroTitle: '赫利奧波利斯星辰古國主神・領航／終結',
      cardCode: 'EG01-001',
      relicToken: '黃金方尖碑',
      glyph: '☀️',
      accentHex: '#d97706',
      isPlayerMain: false,
      bloodOathCost: 15,
      storyAct: '第三幕・赫利奧波利斯太陽船（沙海荷米斯＋量子拉）',
      storyQuote: '「當黃金太陽船駛過量子星軌，黑夜中的一切陰霾都將無所遁形。」',
      innatePassiveTitle: '黃金太陽船・星輝灼燒',
      innatePassiveDesc: '萬能精靈化身量子拉時，學習／筆記任務額外 +20 XP 且水晶回復更豐沛，星辰古國星盤所有能力同步加成至荷米斯！',
    },
    [
      {
        name: '太陽船領航系',
        glyph: '☀️',
        accentHex: '#d97706',
        themeDesc: '元素水晶豐沛滋養、星輝爆發與神聖日光淨化',
        passiveFocus: 'crystal',
        passiveTitles: [
          '日輪光環映照', '太陽舟甲板航跡', '量子星軌校準', '神聖灼燒餘燼',
          '沙漠風衣共鳴', '尼羅星河充能', '黎明光譜聚焦', '太陽船高速巡航',
          '星輝結晶倍增', '永晝能量儲槽', '三重協議導航', '日冕水晶蒸餾',
          '古國星穹共振', '太陽神舟超頻', '永恆日輪領航者',
        ],
        actives: [
          { name: '熾陽淨化光束', glyph: '☀️', desc: '淨化擊破 1 張阻礙牌，並瞬間湧現 +14 💎 元素水晶！', active: { manaCost: 15, breakCount: 1, crystalGain: 14 } },
          { name: '太陽船星輝砲', glyph: '⛵', desc: '擊破 1 張敵牌、獲得 +2 ✦ 星輝與 +15 XP！', active: { manaCost: 22, breakCount: 1, starlightGain: 2, bonusXp: 15 } },
          { name: '量子星軌齊射', glyph: '🌟', desc: '一次擊破 2 張敵牌並回充 +12 💎 水晶！', active: { manaCost: 28, breakCount: 2, crystalGain: 12 } },
          { name: '阿波菲斯討伐光', glyph: '🔥', desc: '擊破 3 張敵牌、粉碎護甲並獲 +2 ✦ 星輝！', active: { manaCost: 36, breakCount: 3, shatterArmor: true, starlightGain: 2 } },
          { name: '雙日永恆耀斑', glyph: '👑', desc: '耀斑焚盡全場全部阻礙牌，+30 ✦ 碎片並回充 +15 💎！', active: { manaCost: 44, breakCount: 99, extraShards: 30, crystalGain: 15 } },
        ],
      },
      {
        name: '黃金方尖碑系',
        glyph: '🏛️',
        accentHex: '#b45309',
        themeDesc: '星盤碎片與萬能元素碎片海量增產、知識智庫飛躍',
        passiveFocus: 'shard',
        passiveTitles: [
          '黃金方尖碑銘刻', '托特星軌卷軸', '古國象形密碼', '星盤碎片聚光鏡',
          '智慧方尖共鳴', '聖書紙莎草記憶', '元素碎片倍增陣', '星辰觀測台視角',
          '金字塔聚能尖頂', '古國寶庫啟封', '星軌編纂加速', '高純度元素萃取',
          '黃金碑文永恆印', '星辰智庫大成', '方尖碑創世光塔',
        ],
        actives: [
          { name: '方尖碑聚能脈衝', glyph: '🏛️', desc: '擊破 1 張敵牌，並立即收穫 +5 🌠 星盤碎片！', active: { manaCost: 15, breakCount: 1, extraStarShards: 5 } },
          { name: '托特星軌編纂', glyph: '📜', desc: '擊破 1 張敵牌、補抽手牌並獲 +20 ✦ 碎片。', active: { manaCost: 22, breakCount: 1, drawHand: true, extraShards: 20 } },
          { name: '黃金金字塔共振', glyph: '🔺', desc: '擊破 2 張敵牌並獲得 +8 🌠 星盤碎片與 +20 XP！', active: { manaCost: 30, breakCount: 2, extraStarShards: 8, bonusXp: 20 } },
          { name: '古國星圖全展開', glyph: '🌌', desc: '擊破 3 張敵牌並獲 +10 🌠 星盤碎片！', active: { manaCost: 36, breakCount: 3, extraStarShards: 10 } },
          { name: '黃金方尖碑・終極覺醒', glyph: '✨', desc: '清場全數阻礙牌，贈送 +16 🌠 星盤碎片與 +35 ✦ 碎片！', active: { manaCost: 45, breakCount: 99, extraStarShards: 16, extraShards: 35 } },
        ],
      },
      {
        name: '瑪阿特天秤系',
        glyph: '⚖️',
        accentHex: '#92400e',
        themeDesc: '靈魂天秤均衡、解除封緘與工作休憩和諧防過勞',
        passiveFocus: 'focus',
        passiveTitles: [
          '真理羽毛權衡', '阿努比斯審判眼', '日夜節律校準', '過載壓力釋放',
          '天秤均衡光環', '靈魂淨化護盾', '延遲罪惡感消融', '古國冥想靜心',
          '雙軌平衡推進', '黃金律法調停', '心靈熵減天秤', '神聖秩序恢復',
          '三重協議調和', '真理羽翼全展開', '赫利奧波利斯永衡',
        ],
        actives: [
          { name: '瑪阿特靈魂校準', glyph: '⚖️', desc: '擊破 1 張敵牌、清除延期封緘並獲 +1 ✦ 星輝。', active: { manaCost: 16, breakCount: 1, unseal: true, starlightGain: 1 } },
          { name: '真理羽翼淨化', glyph: '🪶', desc: '擊破 1 張敵牌、展開專注護盾並獲 +1 ◈ 魂能。', active: { manaCost: 22, breakCount: 1, focusShield: true, soulGain: 1 } },
          { name: '天秤終審裁決', glyph: '👁️', desc: '擊破 2 張敵牌、解除封緘並 +25 XP！', active: { manaCost: 28, breakCount: 2, unseal: true, bonusXp: 25 } },
          { name: '太陽舟護衛結界', glyph: '🛡️', desc: '擊破 3 張敵牌、展開護盾並 +10 💎 水晶！', active: { manaCost: 36, breakCount: 3, focusShield: true, crystalGain: 10 } },
          { name: '真理終章：星辰永晝', glyph: '☀️', desc: '清場全部阻礙牌，解除封緘並賦予 1.5× 獎勵！', active: { manaCost: 45, breakCount: 99, unseal: true, overdrive15x: true } },
        ],
      },
    ]
  ),

  // ==========================================================================
  // 5. 盟軍陣營旗 #4：高天原幕府神域・高天原幕府陣營 — 天照大御神・光輝女皇
  // ==========================================================================
  makeFaction(
    {
      id: 'takamagahara',
      heroCode: 'HERO-15',
      shortName: '天照大御神',
      sealChar: '輪',
      sealShape: 'circle',
      framePattern: 'radiant',
      framePrimaryHex: '#dc2626',
      frameBg: 'repeating-conic-gradient(from 0deg at 50% 0%,rgba(245,236,215,0.12) 0deg 10deg,transparent 10deg 22deg),linear-gradient(135deg,#660f0f 0%,#a61b1b 55%,#dc2626 100%)',
      frameBorder: '#dc2626',
      sealBg: '#F7F0DC',
      englishTitle: 'Amaterasu, Radiant Empress',
      roleTag: '光輝統帥',
      cardStats: '費 7・攻 5・血 7',
      realmId: 'takamagahara',
      realmName: '高天原神域',
      factionName: '日輪陣營',
      bannerName: '天照大御神日輪旗',
      heroName: '天照大御神・光輝女皇',
      heroTitle: '高天原日輪盟軍主神・光輝統帥',
      cardCode: 'TK01-001',
      relicToken: '八咫鏡',
      glyph: '⛩️',
      accentHex: '#b91c1c',
      isPlayerMain: false,
      bloodOathCost: 15,
      storyAct: '第四幕・高天原霓虹千本鳥居（和風荷米斯＋天照大御神）',
      storyQuote: '「八咫鏡映照永夜之際，天岩戶大開，四神域協定正式締結！」',
      innatePassiveTitle: '日輪神樂・心流祝福',
      innatePassiveDesc: '萬能精靈化身天照大御神時，番茄專注／休憩儀式任務 +25% 獎勵，高天原星盤所有法力減耗與拔刀能力同步加成至荷米斯！',
    },
    [
      {
        name: '八咫鏡反射系',
        glyph: '🪞',
        accentHex: '#b91c1c',
        themeDesc: '精靈法力減耗與回復強化、鏡面反制干擾與專注護盾',
        passiveFocus: 'mana',
        passiveTitles: [
          '八咫鏡微光反射', '朱紅神繩凝神', '大正禮服靈壓', '精靈法力節流',
          '清心結界展開', '雜訊鏡像彈反', '銀金長髮靈流', '雙能量調和法',
          '神鏡法力回湧', '干擾轉化心流', '高天原靈脈連結', '霓虹符文共振',
          '光譜折射減耗', '八咫神鏡覺醒', '女皇絕對鏡域',
        ],
        actives: [
          { name: '八咫鏡光譜反射', glyph: '🪞', desc: '映照擊破 1 張敵牌，並展開防打斷清心護盾！', active: { manaCost: 15, breakCount: 1, focusShield: true } },
          { name: '神鏡雙重映照', glyph: '🌸', desc: '擊破 2 張敵方阻礙牌，並展開清心結界護盾！', active: { manaCost: 23, breakCount: 2, focusShield: true } },
          { name: '永夜封印淨化', glyph: '✨', desc: '擊破 2 張敵牌、解除封緘並補抽 1 張策略手牌！', active: { manaCost: 28, breakCount: 2, unseal: true, drawHand: true } },
          { name: '高天原御神鏡陣', glyph: '🌟', desc: '擊破 3 張敵牌並回充 +12 💎 水晶與 +20 XP！', active: { manaCost: 35, breakCount: 3, crystalGain: 12, bonusXp: 20 } },
          { name: '光輝女皇：八咫神樂', glyph: '👑', desc: '清場全數敵牌、展開神鏡護盾並賦予 1.5× 獎勵！', active: { manaCost: 44, breakCount: 99, focusShield: true, overdrive15x: true } },
        ],
      },
      {
        name: '千本鳥居心流系',
        glyph: '⛩️',
        accentHex: '#059669',
        themeDesc: '番茄鐘專注倍率、微儀式正回饋與習慣連擊暴漲',
        passiveFocus: 'focus',
        passiveTitles: [
          '朱紅鳥居結界', '狐巫女引路鈴', '喝水伸展微儀式', '番茄鐘心流共振',
          '習慣連鎖護符', '深呼吸節奏穩定', '霓虹櫻吹雪靜心', '每日儀式感倍增',
          '無痛進入心流態', '神樂鈴正回饋', '休憩恢復加倍', '靜夜神官庇佑',
          '千重鳥居貫通', '心流永動結界', '高天原和諧之道',
        ],
        actives: [
          { name: '鳥居微儀式祝福', glyph: '⛩️', desc: '擊破 1 張敵牌並免費補抽 1 張策略手牌，+1 ✦ 星輝！', active: { manaCost: 15, breakCount: 1, drawHand: true, starlightGain: 1 } },
          { name: '狐巫女靈鈴啟示', glyph: '🦊', desc: '擊破 1 張敵牌、+25 XP 並獲 +5 🌠 星盤碎片！', active: { manaCost: 22, breakCount: 1, bonusXp: 25, extraStarShards: 5 } },
          { name: '千本鳥居連閃', glyph: '🌺', desc: '擊破 2 張敵牌、+1 ✦ 星輝並 +15 ✦ 碎片！', active: { manaCost: 28, breakCount: 2, starlightGain: 1, extraShards: 15 } },
          { name: '櫻吹雪心流極境', glyph: '🌸', desc: '擊破 3 張敵牌並獲 +30 XP 與 +8 🌠 星盤碎片！', active: { manaCost: 35, breakCount: 3, bonusXp: 30, extraStarShards: 8 } },
          { name: '日輪神樂完全體', glyph: '☀️', desc: '清場所有阻礙牌，+2 ✦ 星輝、+12 星盤碎片與 1.5× 獎勵！', active: { manaCost: 45, breakCount: 99, starlightGain: 2, extraStarShards: 12, overdrive15x: true } },
        ],
      },
      {
        name: '天岩戶日輪系',
        glyph: '⚔️',
        accentHex: '#db2777',
        themeDesc: '2 分鐘劍氣拔刀極速破拖延、須佐雷嵐連斬與天岩戶開門',
        passiveFocus: 'xp',
        passiveTitles: [
          '和風羽織先手', '兩分鐘拔刀心訣', '電磁櫻刃微鳴', '斬斷拖延念頭',
          '居合反擊架勢', '八岐大蛇破鱗術', '須佐雷嵐協奏', '日出破暗先攻',
          '快斬經驗倍增', '瞬發起動動能', '十拳劍破甲韻', '黎明第一道光',
          '天岩戶裂縫微光', '八重斬絕技精進', '創世破曉日輪劍',
        ],
        actives: [
          { name: '天叢雲極速拔刀', glyph: '⚔️', desc: '一閃擊破 1 張阻礙牌，並開啟 120 秒極速拔刀儀！', active: { manaCost: 15, breakCount: 1, quickDraw: true } },
          { name: '電磁八重斬', glyph: '⚡', desc: '擊破 2 張敵牌並粉碎全場護甲！', active: { manaCost: 24, breakCount: 2, shatterArmor: true } },
          { name: '須佐雷嵐破蛇', glyph: '🌪️', desc: '擊破 2 張敵牌、+30 XP 並開啟拔刀儀！', active: { manaCost: 30, breakCount: 2, bonusXp: 30, quickDraw: true } },
          { name: '日輪破暗三連斬', glyph: '🔥', desc: '一口氣擊破 3 張阻礙牌並獲 +1 ◈ 魂能！', active: { manaCost: 36, breakCount: 3, soulGain: 1 } },
          { name: '天岩戶開門大典', glyph: '⛩️', desc: '白金日光清場全敵牌，賦予 1.5× 獎勵與 +2 ✦ 星輝！', active: { manaCost: 45, breakCount: 99, overdrive15x: true, starlightGain: 2 } },
        ],
      },
    ]
  ),
];

export interface StoryEpisodeDef {
  readonly actIndex: number;
  readonly code: string;
  readonly title: string;
  readonly realmName: string;
  readonly factionId: HeroFactionId | 'genesis';
  readonly synopsis: string;
  readonly unlockHint: string;
}

/** 對齊《萬能卡牌・維度信使》影片劇情《第三回合的無聲簽收》五幕進程 */
export const STORY_EPISODES: readonly StoryEpisodeDef[] = [
  {
    actIndex: 0,
    code: 'PROLOGUE',
    title: '序章・雨夜封緘與第三回合覺醒',
    realmName: '奧林匹斯・新亞歷山大',
    factionId: 'radiant',
    synopsis: '黑帝斯與四大神域暗影設下「SEALED +2」封鎖，荷米斯喚醒萬能元鑰核心 OMNI-CORE-01 與萬能精靈，啟動光輝英雄星盤。',
    unlockHint: '玩家扮演荷米斯自動解鎖',
  },
  {
    actIndex: 1,
    code: 'ACT I',
    title: '第一幕・奧林匹斯鐵壁特快',
    realmName: '奧林匹斯・秩序陣營',
    factionId: 'order',
    synopsis: '荷米斯與智略神盾・雅典娜締結血誓同盟，六角埃癸斯全息盾陣展開，化解暗網初戰封鎖。',
    unlockHint: '與【秩序陣營・雅典娜】締結血誓同盟解鎖',
  },
  {
    actIndex: 2,
    code: 'ACT II',
    title: '第二幕・瓦爾哈拉雷霆破冰',
    realmName: '瓦爾哈拉・重工陣營',
    factionId: 'valhalla',
    synopsis: '防寒裝荷米斯跨越彩虹橋，聯手雷霆重錘・機甲索爾擊碎世界樹病毒與厚重裝甲封鎖。',
    unlockHint: '與【瓦爾哈拉重工・機甲索爾】締結血誓同盟解鎖',
  },
  {
    actIndex: 3,
    code: 'ACT III',
    title: '第三幕・赫利奧波利斯太陽船',
    realmName: '赫利奧波利斯・星辰古國',
    factionId: 'star_kingdom',
    synopsis: '沙海特派荷米斯登上太陽船領航者・量子拉之舟，以黃金方尖碑與瑪阿特天秤驅散阿波菲斯暗影。',
    unlockHint: '與【星辰古國・量子拉】締結血誓同盟解鎖',
  },
  {
    actIndex: 4,
    code: 'ACT IV',
    title: '第四幕・高天原霓虹千本鳥居',
    realmName: '高天原幕府',
    factionId: 'takamagahara',
    synopsis: '和風特派荷米斯攜手天照大御神・光輝女皇，以八咫鏡喚醒日輪神樂完全體，簽署四神域協定！',
    unlockHint: '與【高天原幕府・天照大御神】締結血誓同盟解鎖',
  },
  {
    actIndex: 5,
    code: 'FINALE',
    title: '終章・時間沙漏定格與無聲簽收',
    realmName: '創世中樞・零號機房',
    factionId: 'genesis',
    synopsis: '克洛諾斯發動全局時間回滾，時間沙漏在衝擊波中定格！荷米斯高舉全彩 OMNI-CORE-01 與四大盟軍化身合力完成不可篡改的最終簽收。',
    unlockHint: '集結全部 4 大盟軍血誓同盟（雅典娜＋機甲索爾＋量子拉＋天照大御神）解鎖',
  },
];

export const ALLY_FACTIONS: readonly HeroFactionDef[] = HERO_FACTIONS.filter((f) => !f.isPlayerMain);

export function getHeroFactionById(id: HeroFactionId): HeroFactionDef {
  return HERO_FACTIONS.find((f) => f.id === id) ?? HERO_FACTIONS[0]!;
}

export function getHeroStarNodeById(
  nodeId: string
): { faction: HeroFactionDef; branch: HeroStarBranchDef; node: HeroStarNodeDef } | null {
  for (const faction of HERO_FACTIONS) {
    for (const branch of faction.branches) {
      const node = branch.nodes.find((n) => n.id === nodeId);
      if (node) return { faction, branch, node };
    }
  }
  return null;
}

export function getDevotionTierInfo(tier: number) {
  const safe = Math.max(1, Math.min(4, Math.floor(tier)));
  return DEVOTION_TIER_COSTS.find((d) => d.tier === safe) ?? DEVOTION_TIER_COSTS[0]!;
}
