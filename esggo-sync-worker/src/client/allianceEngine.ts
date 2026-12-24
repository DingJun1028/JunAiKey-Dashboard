/**
 * 聯盟推廣系統引擎（Alliance Referral & Rewards Engine）
 * - 專屬推廣碼 & 推廣連結（含 ?ref= 自動歸因）
 * - 聯盟統計儀表板（點擊、註冊、活躍盟友、轉化率、階級進度）
 * - 聯盟獎勵領取與完整領取記錄明細
 */

export type AllianceRewardKind = 'milestone' | 'commission' | 'oath_promo' | 'welcome_ref';
export type AllianceRewardStatus = 'claimed' | 'pending';

export interface AllianceTierDef {
  readonly id: string;
  readonly name: string;
  readonly glyph: string;
  readonly minSignups: number;
  readonly commissionPct: number;
  readonly badgeColor: string;
}

export const ALLIANCE_TIERS: readonly AllianceTierDef[] = [
  { id: 'initiate', name: '見習引路人', glyph: '🌱', minSignups: 0, commissionPct: 10, badgeColor: '#10b981' },
  { id: 'silver_wing', name: '銀翼特派官', glyph: '🪽', minSignups: 3, commissionPct: 15, badgeColor: '#0284c7' },
  { id: 'gold_herald', name: '黃金盟約使', glyph: '🏅', minSignups: 10, commissionPct: 20, badgeColor: '#d97706' },
  { id: 'genesis_partner', name: '創世合夥人', glyph: '👑', minSignups: 25, commissionPct: 30, badgeColor: '#7c3aed' },
];

export interface AllianceMilestoneDef {
  readonly id: string;
  readonly title: string;
  readonly requirementType: 'clicks' | 'signups' | 'activeAllies' | 'oathShares';
  readonly threshold: number;
  readonly rewardShards: number;
  readonly rewardStarlight: number;
  readonly rewardElementShards: number;
  readonly rewardCredit: number; // 聯盟積分 / NT$ 折抵點數
}

export const ALLIANCE_MILESTONES: readonly AllianceMilestoneDef[] = [
  {
    id: 'ms-first-share',
    title: '初試啼聲：推廣連結達 5 次點擊',
    requirementType: 'clicks',
    threshold: 5,
    rewardShards: 60,
    rewardStarlight: 1,
    rewardElementShards: 15,
    rewardCredit: 50,
  },
  {
    id: 'ms-first-ally',
    title: '首名盟友加入：成功邀請 1 位新特派員',
    requirementType: 'signups',
    threshold: 1,
    rewardShards: 120,
    rewardStarlight: 2,
    rewardElementShards: 30,
    rewardCredit: 100,
  },
  {
    id: 'ms-oath-herald',
    title: '誓言見證者：公開推廣誓言達 3 次',
    requirementType: 'oathShares',
    threshold: 3,
    rewardShards: 100,
    rewardStarlight: 1,
    rewardElementShards: 25,
    rewardCredit: 80,
  },
  {
    id: 'ms-silver-squad',
    title: '銀翼小隊：累積 5 位註冊盟友',
    requirementType: 'signups',
    threshold: 5,
    rewardShards: 300,
    rewardStarlight: 3,
    rewardElementShards: 60,
    rewardCredit: 300,
  },
  {
    id: 'ms-active-guild',
    title: '黃金盟約：累積 3 位活躍推進盟友',
    requirementType: 'activeAllies',
    threshold: 3,
    rewardShards: 400,
    rewardStarlight: 4,
    rewardElementShards: 80,
    rewardCredit: 500,
  },
];

export interface AllianceRewardClaimRecord {
  readonly id: string;
  readonly milestoneId?: string;
  readonly title: string;
  readonly kind: AllianceRewardKind;
  readonly shards: number;
  readonly starlight: number;
  readonly elementShards: number;
  readonly creditPoints: number;
  readonly status: AllianceRewardStatus;
  readonly claimedAt: string;
}

export interface AllianceInvitedAlly {
  readonly id: string;
  readonly nickname: string;
  readonly joinedAt: string;
  readonly source: 'link' | 'oath_card' | 'code';
  readonly active: boolean;
  readonly commissionCredit: number;
}

export interface AlliancePromoState {
  readonly referralCode: string;
  readonly boundReferrerCode: string | null;
  readonly stats: {
    readonly clicks: number;
    readonly signups: number;
    readonly activeAllies: number;
    readonly oathShares: number;
    readonly pendingCredit: number;
    readonly totalClaimedCredit: number;
    readonly totalClaimedShards: number;
  };
  readonly claimedMilestoneIds: readonly string[];
  readonly rewardClaims: readonly AllianceRewardClaimRecord[];
  readonly invitedAllies: readonly AllianceInvitedAlly[];
}

export const ALLIANCE_BASE_URL = 'https://dingjun1028.github.io/JunAiKey-Dashboard/';

export function generateReferralCode(seed?: string): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  if (seed) {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    for (let i = 0; i < 6; i++) {
      suffix += alphabet[Math.abs(hash >>> (i * 5)) % alphabet.length];
    }
  } else {
    for (let i = 0; i < 6; i++) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return `OMNI-${suffix}`;
}

export function buildReferralUrl(code: string, extraParams?: { oath?: string }): string {
  const clean = code.trim().toUpperCase() || 'OMNI-ORIGIN';
  const params = new URLSearchParams({ ref: clean });
  if (extraParams?.oath) params.set('oath', extraParams.oath);
  return `${ALLIANCE_BASE_URL}?${params.toString()}`;
}

export function createInitialAllianceState(seed?: string): AlliancePromoState {
  return {
    referralCode: generateReferralCode(seed ?? 'OMNIKEY-DEFAULT'),
    boundReferrerCode: null,
    stats: {
      clicks: 0,
      signups: 0,
      activeAllies: 0,
      oathShares: 0,
      pendingCredit: 0,
      totalClaimedCredit: 0,
      totalClaimedShards: 0,
    },
    claimedMilestoneIds: [],
    rewardClaims: [],
    invitedAllies: [],
  };
}

export function hydrateAllianceState(raw: unknown): AlliancePromoState {
  const base = createInitialAllianceState();
  if (!raw || typeof raw !== 'object') return base;
  const p = raw as Partial<AlliancePromoState>;
  return {
    referralCode:
      typeof p.referralCode === 'string' && p.referralCode.trim().length >= 4
        ? p.referralCode.trim().toUpperCase()
        : base.referralCode,
    boundReferrerCode:
      typeof p.boundReferrerCode === 'string' && p.boundReferrerCode.trim()
        ? p.boundReferrerCode.trim().toUpperCase()
        : null,
    stats: {
      clicks: typeof p.stats?.clicks === 'number' ? Math.max(0, Math.floor(p.stats.clicks)) : 0,
      signups: typeof p.stats?.signups === 'number' ? Math.max(0, Math.floor(p.stats.signups)) : 0,
      activeAllies:
        typeof p.stats?.activeAllies === 'number' ? Math.max(0, Math.floor(p.stats.activeAllies)) : 0,
      oathShares:
        typeof p.stats?.oathShares === 'number' ? Math.max(0, Math.floor(p.stats.oathShares)) : 0,
      pendingCredit:
        typeof p.stats?.pendingCredit === 'number' ? Math.max(0, Math.floor(p.stats.pendingCredit)) : 0,
      totalClaimedCredit:
        typeof p.stats?.totalClaimedCredit === 'number'
          ? Math.max(0, Math.floor(p.stats.totalClaimedCredit))
          : 0,
      totalClaimedShards:
        typeof p.stats?.totalClaimedShards === 'number'
          ? Math.max(0, Math.floor(p.stats.totalClaimedShards))
          : 0,
    },
    claimedMilestoneIds: Array.isArray(p.claimedMilestoneIds)
      ? p.claimedMilestoneIds.filter((s): s is string => typeof s === 'string')
      : [],
    rewardClaims: Array.isArray(p.rewardClaims) ? p.rewardClaims : [],
    invitedAllies: Array.isArray(p.invitedAllies) ? p.invitedAllies : [],
  };
}

export function resolveAllianceTier(signups: number): {
  current: AllianceTierDef;
  next: AllianceTierDef | null;
  progressPct: number;
} {
  let current = ALLIANCE_TIERS[0]!;
  let next: AllianceTierDef | null = null;
  for (let i = 0; i < ALLIANCE_TIERS.length; i++) {
    const tier = ALLIANCE_TIERS[i]!;
    if (signups >= tier.minSignups) {
      current = tier;
      next = ALLIANCE_TIERS[i + 1] ?? null;
    }
  }
  const progressPct = next
    ? Math.min(
        100,
        Math.round(((signups - current.minSignups) / Math.max(1, next.minSignups - current.minSignups)) * 100)
      )
    : 100;
  return { current, next, progressPct };
}

export function computeAllianceConversionRate(stats: AlliancePromoState['stats']): number {
  if (stats.clicks <= 0) return 0;
  return Math.min(100, Math.round((stats.signups / stats.clicks) * 1000) / 10);
}

export function isMilestoneReady(
  alliance: AlliancePromoState,
  ms: AllianceMilestoneDef
): boolean {
  if (alliance.claimedMilestoneIds.includes(ms.id)) return false;
  const val = alliance.stats[ms.requirementType];
  return val >= ms.threshold;
}

export function buildOathPromotionCopy(params: {
  oathText: string;
  witnessName?: string;
  referralCode: string;
  tag?: string;
}): string {
  const url = buildReferralUrl(params.referralCode, { oath: 'public' });
  const tagLine = params.tag ? `${params.tag} ` : '';
  const witnessLine = params.witnessName ? `\n👥 見證人：${params.witnessName}` : '';
  return [
    `🛡️【萬能元鑰・公開誓言宣告】`,
    `我已正式立下誓言：「${params.oathText}」${witnessLine}`,
    `歡迎一起加入《萬能元鑰・始源》RPG 生產力宇宙，互相見證打卡成長！`,
    `🔗 專屬聯盟邀請連結：${url}`,
    `🎫 推廣碼：${params.referralCode}`,
    `${tagLine}#萬能元鑰 #自律誓言 #習慣養成`,
  ].join('\n');
}

function formatClaimTimestamp(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} ${hh}:${mm}`;
}

export function customizeReferralCode(
  alliance: AlliancePromoState,
  rawCode: string
): { alliance: AlliancePromoState; error?: string } {
  const cleaned = rawCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
  if (cleaned.length < 4 || cleaned.length > 20) {
    return { alliance, error: '推廣碼需為 4～20 碼英數或連字號（例如 OMNI-HERO88）' };
  }
  return {
    alliance: {
      ...alliance,
      referralCode: cleaned,
    },
  };
}

export function recordAllianceReferralEvent(
  alliance: AlliancePromoState,
  event:
    | { type: 'click'; count?: number }
    | { type: 'oath_share' }
    | { type: 'signup'; nickname: string; source: 'link' | 'oath_card' | 'code'; active?: boolean }
): AlliancePromoState {
  if (event.type === 'click') {
    return {
      ...alliance,
      stats: {
        ...alliance.stats,
        clicks: alliance.stats.clicks + Math.max(1, event.count ?? 1),
      },
    };
  }
  if (event.type === 'oath_share') {
    return {
      ...alliance,
      stats: {
        ...alliance.stats,
        clicks: alliance.stats.clicks + 1,
        oathShares: alliance.stats.oathShares + 1,
        pendingCredit: alliance.stats.pendingCredit + 15,
      },
    };
  }
  const tier = resolveAllianceTier(alliance.stats.signups + 1).current;
  const creditGain = Math.round(50 * (tier.commissionPct / 10));
  const isActive = event.active ?? true;
  const newAlly: AllianceInvitedAlly = {
    id: `ally-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    nickname: event.nickname.trim() || `特派盟友 #${alliance.stats.signups + 1}`,
    joinedAt: formatClaimTimestamp(),
    source: event.source,
    active: isActive,
    commissionCredit: creditGain,
  };
  return {
    ...alliance,
    stats: {
      ...alliance.stats,
      clicks: Math.max(alliance.stats.clicks + 1, alliance.stats.signups + 1),
      signups: alliance.stats.signups + 1,
      activeAllies: alliance.stats.activeAllies + (isActive ? 1 : 0),
      pendingCredit: alliance.stats.pendingCredit + creditGain,
    },
    invitedAllies: [newAlly, ...alliance.invitedAllies].slice(0, 50),
  };
}

export function bindInboundReferrerCode(
  alliance: AlliancePromoState,
  inboundCode: string
): { alliance: AlliancePromoState; boundNow: boolean; error?: string } {
  const cleaned = inboundCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!cleaned || cleaned.length < 4) {
    return { alliance, boundNow: false, error: '請輸入有效的推薦人推廣碼' };
  }
  if (cleaned === alliance.referralCode) {
    return { alliance, boundNow: false, error: '無法綁定自己的推廣碼喔！' };
  }
  if (alliance.boundReferrerCode) {
    return { alliance, boundNow: false, error: `已綁定推薦人：${alliance.boundReferrerCode}` };
  }
  const claim: AllianceRewardClaimRecord = {
    id: `claim-ref-${Date.now()}`,
    title: `新盟友綁定禮（推薦碼 ${cleaned}）`,
    kind: 'welcome_ref',
    shards: 80,
    starlight: 1,
    elementShards: 20,
    creditPoints: 50,
    status: 'claimed',
    claimedAt: formatClaimTimestamp(),
  };
  return {
    alliance: {
      ...alliance,
      boundReferrerCode: cleaned,
      stats: {
        ...alliance.stats,
        totalClaimedCredit: alliance.stats.totalClaimedCredit + claim.creditPoints,
        totalClaimedShards: alliance.stats.totalClaimedShards + claim.shards,
      },
      rewardClaims: [claim, ...alliance.rewardClaims],
    },
    boundNow: true,
  };
}

export function claimAllianceMilestone(
  alliance: AlliancePromoState,
  milestoneId: string
): {
  alliance: AlliancePromoState;
  claim: AllianceRewardClaimRecord | null;
  error?: string;
} {
  const ms = ALLIANCE_MILESTONES.find((m) => m.id === milestoneId);
  if (!ms) return { alliance, claim: null, error: '找不到該聯盟里程碑' };
  if (alliance.claimedMilestoneIds.includes(ms.id)) {
    return { alliance, claim: null, error: '此聯盟獎勵已領取過' };
  }
  if (!isMilestoneReady(alliance, ms)) {
    return { alliance, claim: null, error: '尚未達成此聯盟里程碑條件' };
  }
  const claim: AllianceRewardClaimRecord = {
    id: `claim-ms-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`,
    milestoneId: ms.id,
    title: ms.title,
    kind: 'milestone',
    shards: ms.rewardShards,
    starlight: ms.rewardStarlight,
    elementShards: ms.rewardElementShards,
    creditPoints: ms.rewardCredit,
    status: 'claimed',
    claimedAt: formatClaimTimestamp(),
  };
  return {
    alliance: {
      ...alliance,
      claimedMilestoneIds: [...alliance.claimedMilestoneIds, ms.id],
      stats: {
        ...alliance.stats,
        totalClaimedCredit: alliance.stats.totalClaimedCredit + claim.creditPoints,
        totalClaimedShards: alliance.stats.totalClaimedShards + claim.shards,
      },
      rewardClaims: [claim, ...alliance.rewardClaims],
    },
    claim,
  };
}

export function claimPendingAllianceCredit(alliance: AlliancePromoState): {
  alliance: AlliancePromoState;
  claim: AllianceRewardClaimRecord | null;
  error?: string;
} {
  const credit = alliance.stats.pendingCredit;
  if (credit <= 0) {
    return { alliance, claim: null, error: '目前沒有待領取的聯盟推廣分潤' };
  }
  const shards = Math.max(20, Math.round(credit * 1.2));
  const elementShards = Math.max(5, Math.round(credit * 0.25));
  const starlight = credit >= 100 ? Math.min(3, Math.floor(credit / 100)) : 0;
  const claim: AllianceRewardClaimRecord = {
    id: `claim-com-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`,
    title: `聯盟推廣分潤結算 (${credit} 盟點)`,
    kind: 'commission',
    shards,
    starlight,
    elementShards,
    creditPoints: credit,
    status: 'claimed',
    claimedAt: formatClaimTimestamp(),
  };
  return {
    alliance: {
      ...alliance,
      stats: {
        ...alliance.stats,
        pendingCredit: 0,
        totalClaimedCredit: alliance.stats.totalClaimedCredit + credit,
        totalClaimedShards: alliance.stats.totalClaimedShards + shards,
      },
      rewardClaims: [claim, ...alliance.rewardClaims],
    },
    claim,
  };
}
