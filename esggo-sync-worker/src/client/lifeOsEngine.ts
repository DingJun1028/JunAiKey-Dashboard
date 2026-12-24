/**
 * Life OS Engine — 融合 MindKit 全方位模組化生活規劃與追蹤系統
 * 模組涵蓋：
 * - 追蹤（OM01-017 生命星盤儀）：心情日記（5色＋圖）、飲食記錄（評分＋早餐開關＋三餐）、記帳本（收支＋內建計算機＋多分類）、目標進度（+1/+5/+10/手動/番茄鐘/正計時）、體重／睡眠／生理期、印記統計與全域搜尋
 * - 備忘（OM01-018 記憶方舟盒）：心願清單（天數追蹤＆圓夢）、紀念時刻（倒數＆累計）、奇思妙想（靈感實現＆轉任務）、彩色資料夾備忘錄
 * - 模組開關：每個子模組皆可獨立開關隱藏，不干擾畫面
 */

import type { RpgAppState } from './rpgStore';
import type { UnifiedScheduleConfig } from './scheduleSpec';

export type MoodLevel = 1 | 2 | 3 | 4 | 5;
export type DietRating = 'good' | 'normal' | 'unhealthy';
export type LedgerType = 'expense' | 'income';
export type PeriodFlow = 'none' | 'light' | 'medium' | 'heavy';
export type IdeaStatus = 'spark' | 'building' | 'realized';

export interface MoodLogEntry {
  readonly dateKey: string;
  readonly level: MoodLevel;
  readonly text: string;
  readonly photoDataUrl?: string;
  readonly updatedAt: string;
}

export interface DietLogEntry {
  readonly dateKey: string;
  readonly rating: DietRating;
  readonly ateBreakfast: boolean;
  readonly breakfast: string;
  readonly lunch: string;
  readonly dinner: string;
  readonly other: string;
  readonly updatedAt: string;
}

export interface LedgerEntry {
  readonly id: string;
  readonly dateKey: string;
  readonly type: LedgerType;
  readonly amount: number;
  readonly category: string;
  readonly account: string;
  readonly note: string;
  readonly createdAt: string;
}

export interface LifeGoalEntry {
  readonly id: string;
  readonly title: string;
  readonly current: number;
  readonly target: number;
  readonly unit: string;
  readonly color: string;
  readonly focusMinutes: number;
  readonly schedule?: UnifiedScheduleConfig;
  readonly createdAt: string;
}

export interface BodyMetricEntry {
  readonly dateKey: string;
  readonly weightKg?: number;
  readonly sleepHours?: number;
  readonly stayedUpLate?: boolean;
  readonly periodFlow?: PeriodFlow;
  readonly updatedAt: string;
}

export interface WishItem {
  readonly id: string;
  readonly title: string;
  readonly createdDate: string; // YYYY-MM-DD
  readonly fulfilled: boolean;
  readonly fulfilledDate?: string;
  readonly note?: string;
}

export interface AnniversaryItem {
  readonly id: string;
  readonly title: string;
  readonly targetDate: string; // YYYY-MM-DD
  readonly kind: 'countdown' | 'since';
  readonly emoji: string;
}

export interface IdeaItem {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
  readonly status: IdeaStatus;
  readonly createdDate: string;
}

export interface MemoFolder {
  readonly id: string;
  readonly name: string;
  readonly color: string;
}

export interface QuickMemoItem {
  readonly id: string;
  readonly folderId: string | null;
  readonly title: string;
  readonly content: string;
  readonly updatedAt: string;
}

export type LifeSubModuleKey =
  | 'mood'
  | 'diet'
  | 'ledger'
  | 'goals'
  | 'weight'
  | 'sleep'
  | 'period'
  | 'wishes'
  | 'anniversaries'
  | 'ideas';

export interface LifeOsState {
  readonly moods: Readonly<Record<string, MoodLogEntry>>;
  readonly diets: Readonly<Record<string, DietLogEntry>>;
  readonly ledger: readonly LedgerEntry[];
  readonly goals: readonly LifeGoalEntry[];
  readonly bodyMetrics: Readonly<Record<string, BodyMetricEntry>>;
  readonly wishes: readonly WishItem[];
  readonly anniversaries: readonly AnniversaryItem[];
  readonly ideas: readonly IdeaItem[];
  readonly memoFolders: readonly MemoFolder[];
  readonly quickMemos: readonly QuickMemoItem[];
  readonly moduleToggles: Readonly<Record<LifeSubModuleKey, boolean>>;
  readonly accentColor: string;
}

export const MOOD_META: readonly {
  readonly level: MoodLevel;
  readonly label: string;
  readonly glyph: string;
  readonly color: string;
  readonly bg: string;
}[] = [
  { level: 1, label: '低落', glyph: '😢', color: '#7c3aed', bg: '#ede9fe' },
  { level: 2, label: '煩躁', glyph: '🙁', color: '#dc2626', bg: '#fee2e2' },
  { level: 3, label: '平靜', glyph: '😐', color: '#2563eb', bg: '#dbeafe' },
  { level: 4, label: '愉快', glyph: '🙂', color: '#16a34a', bg: '#dcfce7' },
  { level: 5, label: '超棒', glyph: '😄', color: '#d97706', bg: '#fef3c7' },
];

export const EXPENSE_CATEGORIES: readonly { readonly id: string; readonly label: string; readonly glyph: string }[] = [
  { id: '餐飲', label: '餐飲', glyph: '🍽️' },
  { id: '購物', label: '購物', glyph: '🛍️' },
  { id: '日用品', label: '日用品', glyph: '🧻' },
  { id: '交通', label: '交通', glyph: '🚌' },
  { id: '水果', label: '水果', glyph: '🍉' },
  { id: '零食', label: '零食', glyph: '🍟' },
  { id: '運動', label: '運動', glyph: '🚴' },
  { id: '娛樂', label: '娛樂', glyph: '🎤' },
];

export const INCOME_CATEGORIES: readonly { readonly id: string; readonly label: string; readonly glyph: string }[] = [
  { id: '薪資', label: '薪資', glyph: '💼' },
  { id: '獎金', label: '獎金', glyph: '🏆' },
  { id: '副業', label: '副業', glyph: '⚡' },
  { id: '投資', label: '投資', glyph: '📈' },
  { id: '其他收入', label: '其他', glyph: '✨' },
];

export const LEDGER_ACCOUNTS = ['預設帳戶', '現金', '銀行卡', '行動支付', '信用卡'] as const;

export const LIFE_ACCENT_SWATCHES = [
  { id: 'citadel-cyan', label: '荷米斯青', hex: '#00829c' },
  { id: 'order-blue', label: '雅典娜藍', hex: '#1e3a8a' },
  { id: 'valhalla-red', label: '索爾赤紅', hex: '#b91c1c' },
  { id: 'sanctuary-green', label: '翡翠聖域', hex: '#15803d' },
  { id: 'ra-gold', label: '太陽古金', hex: '#b45309' },
  { id: 'genesis-violet', label: '創世星紫', hex: '#6d28d9' },
] as const;

export function createInitialLifeOsState(): LifeOsState {
  return {
    moods: {},
    diets: {},
    ledger: [],
    goals: [],
    bodyMetrics: {},
    wishes: [],
    anniversaries: [],
    ideas: [],
    memoFolders: [
      { id: 'folder-general', name: '生活備忘', color: '#4ade80' },
      { id: 'folder-work', name: '工作靈感', color: '#38bdf8' },
    ],
    quickMemos: [],
    moduleToggles: {
      mood: true,
      diet: true,
      ledger: true,
      goals: true,
      weight: true,
      sleep: true,
      period: false, // 預設隱藏，可於模組開關一鍵開啟
      wishes: true,
      anniversaries: true,
      ideas: true,
    },
    accentColor: '#00829c',
  };
}

export function hydrateLifeOsState(raw: unknown): LifeOsState {
  const base = createInitialLifeOsState();
  if (!raw || typeof raw !== 'object') return base;
  const p = raw as Partial<LifeOsState>;
  return {
    moods: p.moods && typeof p.moods === 'object' ? p.moods : base.moods,
    diets: p.diets && typeof p.diets === 'object' ? p.diets : base.diets,
    ledger: Array.isArray(p.ledger) ? p.ledger : base.ledger,
    goals: Array.isArray(p.goals) ? p.goals : base.goals,
    bodyMetrics:
      p.bodyMetrics && typeof p.bodyMetrics === 'object' ? p.bodyMetrics : base.bodyMetrics,
    wishes: Array.isArray(p.wishes) ? p.wishes : base.wishes,
    anniversaries: Array.isArray(p.anniversaries) ? p.anniversaries : base.anniversaries,
    ideas: Array.isArray(p.ideas) ? p.ideas : base.ideas,
    memoFolders:
      Array.isArray(p.memoFolders) && p.memoFolders.length > 0 ? p.memoFolders : base.memoFolders,
    quickMemos: Array.isArray(p.quickMemos) ? p.quickMemos : base.quickMemos,
    moduleToggles: {
      ...base.moduleToggles,
      ...(p.moduleToggles && typeof p.moduleToggles === 'object' ? p.moduleToggles : {}),
    },
    accentColor: typeof p.accentColor === 'string' ? p.accentColor : base.accentColor,
  };
}

/** 安全純算術解析（僅支援數字、小數點、+、-，絕不使用 eval） */
export function evaluateLedgerExpression(expr: string): number {
  const clean = expr.replace(/[^0-9.+\-]/g, '');
  if (!clean) return 0;
  const tokens = clean.match(/[+\-]?[0-9]*\.?[0-9]+/g);
  if (!tokens) return 0;
  let total = 0;
  for (const t of tokens) {
    const n = Number.parseFloat(t);
    if (Number.isFinite(n)) total += n;
  }
  return Math.max(0, Math.round(total * 100) / 100);
}

/** 計算日期與今天的天數差（正數＝距離未來還有 N 天；負數＝已過去 |N| 天） */
export function computeDaysDiffFromToday(dateKey: string, todayKey: string): number {
  const parse = (k: string) => {
    const [y, m, d] = k.split('-').map(Number);
    return Date.UTC(y || 2026, (m || 1) - 1, d || 1);
  };
  return Math.round((parse(dateKey) - parse(todayKey)) / 86_400_000);
}

function nowStamp(): string {
  const d = new Date();
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function upsertMoodLog(
  state: RpgAppState,
  payload: { dateKey: string; level: MoodLevel; text: string; photoDataUrl?: string }
): { state: RpgAppState; isNew: boolean } {
  const life = state.lifeOs ?? createInitialLifeOsState();
  const isNew = !life.moods[payload.dateKey];
  const entry: MoodLogEntry = {
    dateKey: payload.dateKey,
    level: payload.level,
    text: payload.text.trim(),
    photoDataUrl: payload.photoDataUrl,
    updatedAt: nowStamp(),
  };
  return {
    state: {
      ...state,
      xp: state.xp + (isNew ? 15 : 0),
      omniElementShards: state.omniElementShards + (isNew ? 6 : 0),
      heroStats: isNew
        ? { ...state.heroStats, wis: (state.heroStats?.wis ?? 10) + 1 }
        : state.heroStats,
      lifeOs: {
        ...life,
        moods: { ...life.moods, [payload.dateKey]: entry },
      },
    },
    isNew,
  };
}

export function upsertDietLog(
  state: RpgAppState,
  payload: Omit<DietLogEntry, 'updatedAt'>
): { state: RpgAppState; isNew: boolean } {
  const life = state.lifeOs ?? createInitialLifeOsState();
  const isNew = !life.diets[payload.dateKey];
  const entry: DietLogEntry = { ...payload, updatedAt: nowStamp() };
  return {
    state: {
      ...state,
      xp: state.xp + (isNew ? 15 : 0),
      omniElementShards: state.omniElementShards + (isNew ? 6 : 0),
      heroStats: isNew
        ? { ...state.heroStats, vit: (state.heroStats?.vit ?? 10) + 1 }
        : state.heroStats,
      lifeOs: {
        ...life,
        diets: { ...life.diets, [payload.dateKey]: entry },
      },
    },
    isNew,
  };
}

export function addLedgerEntry(
  state: RpgAppState,
  payload: {
    dateKey: string;
    type: LedgerType;
    amount: number;
    category: string;
    account: string;
    note: string;
  }
): { state: RpgAppState; entry: LedgerEntry | null } {
  if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
    return { state, entry: null };
  }
  const life = state.lifeOs ?? createInitialLifeOsState();
  const entry: LedgerEntry = {
    id: `led-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    dateKey: payload.dateKey,
    type: payload.type,
    amount: Math.round(payload.amount * 100) / 100,
    category: payload.category || '餐飲',
    account: payload.account || '預設帳戶',
    note: payload.note.trim(),
    createdAt: nowStamp(),
  };
  return {
    state: {
      ...state,
      xp: state.xp + 10,
      omniElementShards: state.omniElementShards + 4,
      heroStats: { ...state.heroStats, int: (state.heroStats?.int ?? 10) + 1 },
      lifeOs: {
        ...life,
        ledger: [entry, ...life.ledger],
      },
    },
    entry,
  };
}

export function deleteLedgerEntry(state: RpgAppState, id: string): RpgAppState {
  const life = state.lifeOs ?? createInitialLifeOsState();
  return {
    ...state,
    lifeOs: {
      ...life,
      ledger: life.ledger.filter((e) => e.id !== id),
    },
  };
}

export function addLifeGoal(
  state: RpgAppState,
  payload: {
    title: string;
    target: number;
    unit?: string;
    color?: string;
    schedule?: UnifiedScheduleConfig;
  }
): { state: RpgAppState; goal: LifeGoalEntry | null } {
  const title = payload.title.trim();
  if (!title) return { state, goal: null };
  const life = state.lifeOs ?? createInitialLifeOsState();
  const goal: LifeGoalEntry = {
    id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title,
    current: 0,
    target: Math.max(1, Math.round(payload.target || 100)),
    unit: payload.unit?.trim() || '次',
    color: payload.color || '#00829c',
    focusMinutes: 0,
    schedule: payload.schedule,
    createdAt: nowStamp(),
  };
  return {
    state: {
      ...state,
      lifeOs: { ...life, goals: [goal, ...life.goals] },
    },
    goal,
  };
}

export function updateLifeGoalProgress(
  state: RpgAppState,
  goalId: string,
  deltaOrExact: { delta?: number; exact?: number; addFocusMinutes?: number }
): { state: RpgAppState; goalTitle?: string; reachedTarget: boolean } {
  const life = state.lifeOs ?? createInitialLifeOsState();
  const targetGoal = life.goals.find((g) => g.id === goalId);
  if (!targetGoal) return { state, reachedTarget: false };

  const prevCurrent = targetGoal.current;
  const nextCurrent =
    typeof deltaOrExact.exact === 'number'
      ? Math.max(0, deltaOrExact.exact)
      : Math.max(0, prevCurrent + (deltaOrExact.delta ?? 0));
  const nextFocus = targetGoal.focusMinutes + (deltaOrExact.addFocusMinutes ?? 0);
  const reachedTarget = prevCurrent < targetGoal.target && nextCurrent >= targetGoal.target;
  const xpGain = reachedTarget ? 60 : nextCurrent > prevCurrent ? 15 : 0;

  return {
    state: {
      ...state,
      xp: state.xp + xpGain,
      omniElementShards: state.omniElementShards + (reachedTarget ? 25 : nextCurrent > prevCurrent ? 5 : 0),
      starlight: reachedTarget ? Math.min(9, state.starlight + 1) : state.starlight,
      heroStats:
        nextCurrent > prevCurrent
          ? { ...state.heroStats, str: (state.heroStats?.str ?? 10) + (reachedTarget ? 2 : 1) }
          : state.heroStats,
      lifeOs: {
        ...life,
        goals: life.goals.map((g) =>
          g.id === goalId ? { ...g, current: nextCurrent, focusMinutes: nextFocus } : g
        ),
      },
    },
    goalTitle: targetGoal.title,
    reachedTarget,
  };
}

export function deleteLifeGoal(state: RpgAppState, goalId: string): RpgAppState {
  const life = state.lifeOs ?? createInitialLifeOsState();
  return {
    ...state,
    lifeOs: { ...life, goals: life.goals.filter((g) => g.id !== goalId) },
  };
}

export function upsertBodyMetric(
  state: RpgAppState,
  payload: Omit<BodyMetricEntry, 'updatedAt'>
): RpgAppState {
  const life = state.lifeOs ?? createInitialLifeOsState();
  const existing = life.bodyMetrics[payload.dateKey];
  const isNew = !existing;
  const merged: BodyMetricEntry = {
    ...(existing ?? { dateKey: payload.dateKey }),
    ...payload,
    updatedAt: nowStamp(),
  };
  return {
    ...state,
    xp: state.xp + (isNew ? 15 : 0),
    heroStats: isNew
      ? { ...state.heroStats, vit: (state.heroStats?.vit ?? 10) + 1 }
      : state.heroStats,
    lifeOs: {
      ...life,
      bodyMetrics: { ...life.bodyMetrics, [payload.dateKey]: merged },
    },
  };
}

export function addWishItem(
  state: RpgAppState,
  title: string,
  todayKey: string,
  note?: string
): RpgAppState {
  const clean = title.trim();
  if (!clean) return state;
  const life = state.lifeOs ?? createInitialLifeOsState();
  const item: WishItem = {
    id: `wish-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title: clean,
    createdDate: todayKey,
    fulfilled: false,
    note: note?.trim() || undefined,
  };
  return {
    ...state,
    lifeOs: { ...life, wishes: [item, ...life.wishes] },
  };
}

export function toggleWishFulfilled(
  state: RpgAppState,
  wishId: string,
  todayKey: string
): { state: RpgAppState; fulfilledNow: boolean } {
  const life = state.lifeOs ?? createInitialLifeOsState();
  const target = life.wishes.find((w) => w.id === wishId);
  if (!target) return { state, fulfilledNow: false };
  const fulfilledNow = !target.fulfilled;
  return {
    state: {
      ...state,
      xp: state.xp + (fulfilledNow ? 50 : 0),
      starlight: fulfilledNow ? Math.min(9, state.starlight + 1) : state.starlight,
      heroStats: fulfilledNow
        ? { ...state.heroStats, luk: (state.heroStats?.luk ?? 10) + 2 }
        : state.heroStats,
      lifeOs: {
        ...life,
        wishes: life.wishes.map((w) =>
          w.id === wishId
            ? { ...w, fulfilled: fulfilledNow, fulfilledDate: fulfilledNow ? todayKey : undefined }
            : w
        ),
      },
    },
    fulfilledNow,
  };
}

export function deleteWishItem(state: RpgAppState, wishId: string): RpgAppState {
  const life = state.lifeOs ?? createInitialLifeOsState();
  return { ...state, lifeOs: { ...life, wishes: life.wishes.filter((w) => w.id !== wishId) } };
}

export function addAnniversaryItem(
  state: RpgAppState,
  payload: { title: string; targetDate: string; kind: 'countdown' | 'since'; emoji?: string }
): RpgAppState {
  const clean = payload.title.trim();
  if (!clean) return state;
  const life = state.lifeOs ?? createInitialLifeOsState();
  const item: AnniversaryItem = {
    id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title: clean,
    targetDate: payload.targetDate,
    kind: payload.kind,
    emoji: payload.emoji || '🎉',
  };
  return { ...state, lifeOs: { ...life, anniversaries: [item, ...life.anniversaries] } };
}

export function deleteAnniversaryItem(state: RpgAppState, id: string): RpgAppState {
  const life = state.lifeOs ?? createInitialLifeOsState();
  return {
    ...state,
    lifeOs: { ...life, anniversaries: life.anniversaries.filter((a) => a.id !== id) },
  };
}

export function addIdeaItem(
  state: RpgAppState,
  title: string,
  detail: string,
  todayKey: string
): RpgAppState {
  const clean = title.trim();
  if (!clean) return state;
  const life = state.lifeOs ?? createInitialLifeOsState();
  const item: IdeaItem = {
    id: `idea-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title: clean,
    detail: detail.trim(),
    status: 'spark',
    createdDate: todayKey,
  };
  return {
    ...state,
    xp: state.xp + 10,
    lifeOs: { ...life, ideas: [item, ...life.ideas] },
  };
}

export function cycleIdeaStatus(state: RpgAppState, id: string): RpgAppState {
  const life = state.lifeOs ?? createInitialLifeOsState();
  const order: readonly IdeaStatus[] = ['spark', 'building', 'realized'];
  return {
    ...state,
    lifeOs: {
      ...life,
      ideas: life.ideas.map((i) => {
        if (i.id !== id) return i;
        const next = order[(order.indexOf(i.status) + 1) % order.length]!;
        return { ...i, status: next };
      }),
    },
  };
}

export function deleteIdeaItem(state: RpgAppState, id: string): RpgAppState {
  const life = state.lifeOs ?? createInitialLifeOsState();
  return { ...state, lifeOs: { ...life, ideas: life.ideas.filter((i) => i.id !== id) } };
}

export function addMemoFolder(state: RpgAppState, name: string, color: string): RpgAppState {
  const clean = name.trim();
  if (!clean) return state;
  const life = state.lifeOs ?? createInitialLifeOsState();
  return {
    ...state,
    lifeOs: {
      ...life,
      memoFolders: [
        ...life.memoFolders,
        { id: `fld-${Date.now()}`, name: clean, color: color || '#4ade80' },
      ],
    },
  };
}

export function addQuickMemo(
  state: RpgAppState,
  payload: { folderId: string | null; title: string; content: string }
): RpgAppState {
  const title = payload.title.trim() || payload.content.trim().slice(0, 22);
  if (!title) return state;
  const life = state.lifeOs ?? createInitialLifeOsState();
  const memo: QuickMemoItem = {
    id: `qm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    folderId: payload.folderId,
    title,
    content: payload.content.trim(),
    updatedAt: nowStamp(),
  };
  return {
    ...state,
    xp: state.xp + 10,
    lifeOs: { ...life, quickMemos: [memo, ...life.quickMemos] },
  };
}

export function deleteQuickMemo(state: RpgAppState, id: string): RpgAppState {
  const life = state.lifeOs ?? createInitialLifeOsState();
  return {
    ...state,
    lifeOs: { ...life, quickMemos: life.quickMemos.filter((m) => m.id !== id) },
  };
}

export function toggleLifeSubModule(state: RpgAppState, key: LifeSubModuleKey): RpgAppState {
  const life = state.lifeOs ?? createInitialLifeOsState();
  return {
    ...state,
    lifeOs: {
      ...life,
      moduleToggles: {
        ...life.moduleToggles,
        [key]: !life.moduleToggles[key],
      },
    },
  };
}

export function setLifeAccentColor(state: RpgAppState, hex: string): RpgAppState {
  const life = state.lifeOs ?? createInitialLifeOsState();
  return { ...state, lifeOs: { ...life, accentColor: hex } };
}

export interface GlobalSearchHit {
  readonly kind: 'quest' | 'note' | 'daily' | 'mood' | 'ledger' | 'wish' | 'idea' | 'memo';
  readonly badge: string;
  readonly title: string;
  readonly sub: string;
}

/** 全域即時搜尋（橫跨任務、萬能筆記、每日筆記、心情、記帳、心願、奇思妙想與備忘錄） */
export function runGlobalLifeSearch(state: RpgAppState, rawQuery: string): GlobalSearchHit[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];
  const hits: GlobalSearchHit[] = [];
  const life = state.lifeOs ?? createInitialLifeOsState();

  for (const qt of state.quests) {
    if (qt.title.toLowerCase().includes(q) || (qt.description || '').toLowerCase().includes(q)) {
      hits.push({ kind: 'quest', badge: '⚔️ 任務', title: qt.title, sub: qt.status === 'done' ? '已完成' : '進行中' });
    }
  }
  for (const n of state.omniNotes) {
    if (n.title.toLowerCase().includes(q) || n.summary.toLowerCase().includes(q)) {
      hits.push({ kind: 'note', badge: '🧠 萬能筆記', title: n.title, sub: n.tags.join(' ') });
    }
  }
  for (const d of Object.values(state.dailyNotes ?? {})) {
    if (d.title.toLowerCase().includes(q) || d.content.toLowerCase().includes(q)) {
      hits.push({ kind: 'daily', badge: '📅 每日筆記', title: d.title, sub: d.dateKey });
    }
  }
  for (const m of Object.values(life.moods)) {
    if (m.text.toLowerCase().includes(q)) {
      hits.push({ kind: 'mood', badge: '😊 心情', title: m.text.slice(0, 40), sub: m.dateKey });
    }
  }
  for (const l of life.ledger) {
    if (l.category.toLowerCase().includes(q) || l.note.toLowerCase().includes(q)) {
      hits.push({
        kind: 'ledger',
        badge: '💰 記帳',
        title: `${l.type === 'expense' ? '-' : '+'}$${l.amount} ${l.category}`,
        sub: `${l.dateKey} ${l.note}`,
      });
    }
  }
  for (const w of life.wishes) {
    if (w.title.toLowerCase().includes(q)) {
      hits.push({ kind: 'wish', badge: '💙 心願', title: w.title, sub: w.fulfilled ? '已實現' : '追夢中' });
    }
  }
  for (const i of life.ideas) {
    if (i.title.toLowerCase().includes(q) || i.detail.toLowerCase().includes(q)) {
      hits.push({ kind: 'idea', badge: '✨ 奇思妙想', title: i.title, sub: i.createdDate });
    }
  }
  for (const m of life.quickMemos) {
    if (m.title.toLowerCase().includes(q) || m.content.toLowerCase().includes(q)) {
      hits.push({ kind: 'memo', badge: '📝 備忘錄', title: m.title, sub: m.updatedAt });
    }
  }
  return hits.slice(0, 20);
}
