import React, { useMemo, useState } from 'react';
import {
  computeDaysDiffFromToday,
  createInitialLifeOsState,
  evaluateLedgerExpression,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  LEDGER_ACCOUNTS,
  LIFE_ACCENT_SWATCHES,
  MOOD_META,
  runGlobalLifeSearch,
  type DietRating,
  type LedgerType,
  type LifeSubModuleKey,
  type MoodLevel,
  type PeriodFlow,
} from '../lifeOsEngine';
import { getTodayKey, type RpgAppState } from '../rpgStore';
import { getSystemModuleArtifactByKey } from '../tcgRealityCatalog';
import { isSystemModuleActive } from '../tcgRealityEngine';
import {
  createDefaultSchedule,
  formatScheduleBadge,
  type UnifiedScheduleConfig,
} from '../scheduleSpec';
import type { OrderLampTimerMode } from './OrderPomodoroLampModal';
import { ScheduleConfigEditor } from './ScheduleConfigEditor';
import { LongPressZoomCard } from './CardZoomLightbox';
import { SafeDeleteButton } from './OmniIcons';

interface LifeTrackerTabProps {
  readonly state: RpgAppState;
  readonly isLayoutLocked: boolean;
  readonly onUpsertMood: (payload: {
    dateKey: string;
    level: MoodLevel;
    text: string;
    photoDataUrl?: string;
  }) => void;
  readonly onUpsertDiet: (payload: {
    dateKey: string;
    rating: DietRating;
    ateBreakfast: boolean;
    breakfast: string;
    lunch: string;
    dinner: string;
    other: string;
  }) => void;
  readonly onAddLedger: (payload: {
    dateKey: string;
    type: LedgerType;
    amount: number;
    category: string;
    account: string;
    note: string;
  }) => void;
  readonly onDeleteLedger: (id: string) => void;
  readonly onAddGoal: (payload: {
    title: string;
    target: number;
    unit: string;
    schedule?: UnifiedScheduleConfig;
  }) => void;
  readonly onUpdateGoal: (
    goalId: string,
    patch: { delta?: number; exact?: number }
  ) => void;
  readonly onDeleteGoal: (goalId: string) => void;
  readonly onLaunchLampForGoal: (goalId: string, mode: OrderLampTimerMode) => void;
  readonly onUpsertBodyMetric: (payload: {
    dateKey: string;
    weightKg?: number;
    sleepHours?: number;
    stayedUpLate?: boolean;
    periodFlow?: PeriodFlow;
  }) => void;
  readonly onToggleSubModule: (key: LifeSubModuleKey) => void;
  readonly onSetAccentColor: (hex: string) => void;
  readonly onOpenModuleEquip: () => void;
  readonly onShowToast: (msg: string) => void;
}

const SUB_MODULE_LABELS: readonly { readonly key: LifeSubModuleKey; readonly label: string }[] = [
  { key: 'mood', label: '😊 心情日記' },
  { key: 'diet', label: '🍽️ 飲食記錄' },
  { key: 'ledger', label: '💰 記帳本' },
  { key: 'goals', label: '🎯 目標進度' },
  { key: 'weight', label: '⚖️ 體重' },
  { key: 'sleep', label: '🌙 睡眠' },
  { key: 'period', label: '🌸 生理期' },
];

export function LifeTrackerTab({
  state,
  isLayoutLocked,
  onUpsertMood,
  onUpsertDiet,
  onAddLedger,
  onDeleteLedger,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
  onLaunchLampForGoal,
  onUpsertBodyMetric,
  onToggleSubModule,
  onSetAccentColor,
  onOpenModuleEquip,
  onShowToast,
}: LifeTrackerTabProps) {
  const unlocked = isSystemModuleActive(state, 'life_tracker');
  const life = state.lifeOs ?? createInitialLifeOsState();
  const todayKey = getTodayKey();
  const [activeDate, setActiveDate] = useState(todayKey);
  const [globalQuery, setGlobalQuery] = useState('');
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
  const [showStatsDrawer, setShowStatsDrawer] = useState(false);
  const [statsRangeDays, setStatsRangeDays] = useState<7 | 14 | 30 | 9999>(7);

  // 心情日記狀態
  const savedMood = life.moods[activeDate];
  const [moodLevel, setMoodLevel] = useState<MoodLevel>(savedMood?.level ?? 4);
  const [moodText, setMoodText] = useState(savedMood?.text ?? '');
  const [moodPhoto, setMoodPhoto] = useState<string | undefined>(savedMood?.photoDataUrl);
  const [moodEditorOpen, setMoodEditorOpen] = useState(false);

  // 飲食記錄狀態
  const savedDiet = life.diets[activeDate];
  const [dietRating, setDietRating] = useState<DietRating>(savedDiet?.rating ?? 'normal');
  const [ateBreakfast, setAteBreakfast] = useState<boolean>(savedDiet?.ateBreakfast ?? true);
  const [breakfast, setBreakfast] = useState(savedDiet?.breakfast ?? '');
  const [lunch, setLunch] = useState(savedDiet?.lunch ?? '');
  const [dinner, setDinner] = useState(savedDiet?.dinner ?? '');
  const [otherMeal, setOtherMeal] = useState(savedDiet?.other ?? '');
  const [dietEditorOpen, setDietEditorOpen] = useState(false);

  // 記帳本（內建安全計算機）
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [ledgerType, setLedgerType] = useState<LedgerType>('expense');
  const [calcExpr, setCalcExpr] = useState('0');
  const [ledgerCategory, setLedgerCategory] = useState('餐飲');
  const [ledgerAccount, setLedgerAccount] = useState<string>(LEDGER_ACCOUNTS[0]);
  const [ledgerNote, setLedgerNote] = useState('');

  // 目標／里程碑進度追蹤
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('100');
  const [goalUnit, setGoalUnit] = useState('次');
  const [showGoalSchedule, setShowGoalSchedule] = useState(false);
  const [goalSchedule, setGoalSchedule] = useState<UnifiedScheduleConfig>(() =>
    createDefaultSchedule('milestone')
  );
  const [goalMenuId, setGoalMenuId] = useState<string | null>(null);
  const [manualGoalVal, setManualGoalVal] = useState('');

  // 體重／睡眠／生理期
  const savedBody = life.bodyMetrics[activeDate];
  const [weightInput, setWeightInput] = useState(savedBody?.weightKg ? String(savedBody.weightKg) : '');
  const [sleepInput, setSleepInput] = useState(savedBody?.sleepHours ? String(savedBody.sleepHours) : '');
  const [stayedUpLate, setStayedUpLate] = useState(Boolean(savedBody?.stayedUpLate));
  const [periodFlow, setPeriodFlow] = useState<PeriodFlow>(savedBody?.periodFlow ?? 'none');

  const searchHits = useMemo(() => runGlobalLifeSearch(state, globalQuery), [state, globalQuery]);

  // 本月收支總計
  const monthPrefix = activeDate.slice(0, 7);
  const ledgerSummary = useMemo(() => {
    let expense = 0;
    let income = 0;
    for (const e of life.ledger) {
      if (e.dateKey.startsWith(monthPrefix)) {
        if (e.type === 'expense') expense += e.amount;
        else income += e.amount;
      }
    }
    return {
      expense: Math.round(expense * 100) / 100,
      income: Math.round(income * 100) / 100,
      balance: Math.round((income - expense) * 100) / 100,
    };
  }, [life.ledger, monthPrefix]);

  // 印記統計（7天/14天/30天/所有）
  const analytics = useMemo(() => {
    const doneQuests = state.quests.filter((q) => q.status === 'done').length;
    const activeQuests = state.quests.filter((q) => q.status === 'active').length;
    const totalQuests = doneQuests + activeQuests;
    const completionRate = totalQuests > 0 ? Math.round((doneQuests / totalQuests) * 100) : 0;

    let rangeXp = 0;
    let rangeDone = 0;
    let rangePomo = 0;
    let activeDays = 0;
    for (const [k, d] of Object.entries(state.dailyLog ?? {})) {
      const diff = Math.abs(computeDaysDiffFromToday(k, todayKey));
      if (diff <= statsRangeDays) {
        activeDays += 1;
        rangeXp += d.xp ?? 0;
        rangeDone += d.quests ?? 0;
        rangePomo += d.pomodoros ?? 0;
      }
    }
    const denom = Math.max(1, Math.min(statsRangeDays, activeDays || 1));
    return {
      totalQuests,
      doneQuests,
      activeQuests,
      completionRate,
      avgPerDay: (rangeDone / denom).toFixed(1),
      rangeXp,
      rangePomo,
      moodCount: Object.keys(life.moods).length,
      dietCount: Object.keys(life.diets).length,
      ledgerCount: life.ledger.length,
    };
  }, [state.quests, state.dailyLog, todayKey, statsRangeDays, life.moods, life.diets, life.ledger]);

  if (!unlocked) {
    const def = getSystemModuleArtifactByKey('life_tracker');
    const owned = def ? (state.collection[def.collectionId] ?? 0) > 0 : false;
    return (
      <div className="citadel-fade citadel-panel border-2 border-dashed border-[var(--gold-dark)] bg-gradient-to-b from-[#fffdf7] to-[#f4ead4] p-4 text-center space-y-3">
        <div className="text-[10px] citadel-sans font-bold tracking-[2px] text-[var(--accent-dark)]">
          LIFE OS ARTIFACT · 生命星盤儀未裝備
        </div>
        {def && (
          <LongPressZoomCard
            card={{
              code: def.id,
              name: def.name,
              subtitle: def.slotLabel,
              rarity: def.rarity,
              glyph: def.glyph,
              effectTitle: def.systemEffectTitle,
              effectDesc: def.systemEffectDesc,
              flavorText: def.flavorText,
              ownedLabel: owned ? '✓ 已擁有（目前拔除）' : `未解鎖（✦ ${def.unlockCostShards}）`,
            }}
            className="mx-auto max-w-[260px] rounded-2xl border-2 border-[var(--gold)] bg-[#fffef9] p-3 shadow-sm cursor-pointer"
          >
            <div className="text-3xl">{def.glyph}</div>
            <div className="text-sm font-bold text-[#2a241c] mt-1">{def.name}</div>
            <div className="text-[10px] citadel-sans text-[var(--gold-dark)] mt-0.5">
              {def.id} · {def.rarity}（長按放大看卡面）
            </div>
          </LongPressZoomCard>
        )}
        <p className="text-xs citadel-sans text-[var(--ink-muted)] leading-relaxed">
          「心情・飲食・記帳本・目標進度・睡眠體重・印記統計」由系統神具 <strong>【OM01-017 生命星盤儀】</strong> 提供能力。
        </p>
        <button type="button" onClick={onOpenModuleEquip} className="citadel-btn-primary !py-2 !text-xs">
          {owned ? '📊 立即裝回【OM01-017 生命星盤儀】' : '⚔️ 前往神器模組插槽解鎖'}
        </button>
      </div>
    );
  }

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_200_000) {
      onShowToast('圖片請小於 1.2 MB，方便離線保存於本機與雲端！');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setMoodPhoto(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleCalcKey = (key: string) => {
    if (key === 'BACK') {
      setCalcExpr((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }
    if (key === '=') {
      const val = evaluateLedgerExpression(calcExpr);
      setCalcExpr(String(val));
      return;
    }
    if (key === '+' || key === '-') {
      setCalcExpr((prev) => (/[+\-]$/.test(prev) ? prev.slice(0, -1) + key : prev + key));
      return;
    }
    setCalcExpr((prev) => (prev === '0' && key !== '.' ? key : prev + key));
  };

  const handleCommitLedger = () => {
    const amount = evaluateLedgerExpression(calcExpr);
    if (amount <= 0) {
      onShowToast('請輸入大於 0 的金額！');
      return;
    }
    onAddLedger({
      dateKey: activeDate,
      type: ledgerType,
      amount,
      category: ledgerCategory,
      account: ledgerAccount,
      note: ledgerNote,
    });
    setCalcExpr('0');
    setLedgerNote('');
    setLedgerOpen(false);
  };

  const activeCategories = ledgerType === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const currentMoodMeta = MOOD_META.find((m) => m.level === (savedMood?.level ?? moodLevel)) ?? MOOD_META[3]!;

  return (
    <div className="citadel-fade space-y-2.5">
      {/* 頂部：全域搜尋 ＋ 日期選取 ＋ 統計印記 / 模組開關快捷鈕 */}
      <div className="citadel-panel !py-2 space-y-2 border-[var(--accent)]">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={globalQuery}
            onChange={(e) => setGlobalQuery(e.target.value)}
            placeholder="🔍 全域搜尋（任務、心情、記帳、心願、筆記…）"
            className="citadel-input flex-1 !py-1.5 !text-xs"
          />
          <button
            type="button"
            onClick={() => setShowStatsDrawer((v) => !v)}
            className={`px-2 py-1.5 rounded-lg border text-[10.5px] citadel-sans font-bold cursor-pointer shrink-0 ${
              showStatsDrawer
                ? 'bg-[#2a241c] text-[#ebd49a] border-[#c9a14a]'
                : 'bg-white text-[var(--ink)] border-[var(--border-line)]'
            }`}
            title="展開印記與任務統計儀表板"
          >
            📈 統計
          </button>
          <button
            type="button"
            onClick={() => setShowSettingsDrawer((v) => !v)}
            className={`px-2 py-1.5 rounded-lg border text-[10.5px] citadel-sans font-bold cursor-pointer shrink-0 ${
              showSettingsDrawer
                ? 'bg-[var(--accent)] text-white border-[var(--accent-dark)]'
                : 'bg-white text-[var(--ink)] border-[var(--border-line)]'
            }`}
            title="開關各生活追蹤模組＆切換主題色"
          >
            ⚙️ 視圖
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 text-[10.5px] citadel-sans">
          <span className="font-bold text-[var(--gold-dark)]">📅 追蹤日期：</span>
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={activeDate}
              onChange={(e) => setActiveDate(e.target.value || todayKey)}
              className="citadel-input !w-auto !py-0.5 !px-2 !text-[11px] tabular-nums"
            />
            {activeDate !== todayKey && (
              <button
                type="button"
                onClick={() => setActiveDate(todayKey)}
                className="px-2 py-0.5 rounded bg-[#e6f7fa] text-[var(--accent-dark)] font-bold cursor-pointer"
              >
                今天
              </button>
            )}
          </div>
        </div>

        {/* 全域搜尋結果即時展開 */}
        {globalQuery.trim() && (
          <div className="pt-1.5 border-t border-[var(--border-line)] space-y-1 max-h-44 overflow-y-auto">
            {searchHits.length === 0 ? (
              <div className="text-[11px] citadel-sans text-[var(--ink-muted)] text-center py-2">
                找不到包含「{globalQuery}」的紀錄
              </div>
            ) : (
              searchHits.map((h, i) => (
                <div
                  key={`${h.kind}-${i}`}
                  className="rounded-lg border border-[var(--border-line)] bg-[#fffef9] px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] citadel-sans font-bold text-[var(--accent-dark)] mr-1.5">
                      {h.badge}
                    </span>
                    <span className="font-bold text-[#2a241c]">{h.title}</span>
                  </div>
                  <span className="text-[10px] citadel-sans text-[var(--ink-muted)] shrink-0">{h.sub}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* 模組開關與 6 色主題快選 */}
      {showSettingsDrawer && (
        <div className="citadel-panel space-y-2 border-[var(--gold)] bg-[#fffef9]">
          <div className="text-xs font-bold text-[var(--gold-dark)]">⚙️ 追蹤功能開關與主題色</div>
          <div className="flex flex-wrap gap-1.5">
            {SUB_MODULE_LABELS.map((m) => {
              const on = life.moduleToggles[m.key];
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => onToggleSubModule(m.key)}
                  className={`px-2 py-1 rounded-full text-[10.5px] citadel-sans font-bold border cursor-pointer ${
                    on
                      ? 'bg-[#006f85] text-white border-[#005566]'
                      : 'bg-white text-[var(--ink-muted)] border-[var(--border-line)]'
                  }`}
                >
                  {on ? '✓ ' : '○ '}
                  {m.label}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border-line)]/70">
            <span className="text-[10.5px] citadel-sans font-bold text-[var(--ink-muted)]">🎨 強調色：</span>
            <div className="flex items-center gap-1.5">
              {LIFE_ACCENT_SWATCHES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSetAccentColor(s.hex)}
                  aria-label={s.label}
                  title={s.label}
                  className={`w-6 h-6 rounded-full cursor-pointer border-2 ${
                    life.accentColor === s.hex ? 'border-[#2a241c] scale-110' : 'border-white shadow'
                  }`}
                  style={{ backgroundColor: s.hex }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 印記與統計儀表板（7天 / 2週 / 1個月 / 所有） */}
      {showStatsDrawer && (
        <div className="citadel-panel space-y-2 border-[var(--gold-dark)] bg-gradient-to-b from-[#fffef9] to-[#f4ead5]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--gold-dark)]">📈 印記統計儀表板</span>
            <div className="flex gap-1">
              {(
                [
                  { d: 7, l: '7天' },
                  { d: 14, l: '2週' },
                  { d: 30, l: '1月' },
                  { d: 9999, l: '所有' },
                ] as const
              ).map((r) => (
                <button
                  key={r.d}
                  type="button"
                  onClick={() => setStatsRangeDays(r.d)}
                  className={`px-2 py-0.5 rounded-full text-[10px] citadel-sans font-bold cursor-pointer ${
                    statsRangeDays === r.d
                      ? 'bg-[#2a241c] text-[#ebd49a]'
                      : 'bg-white text-[var(--ink-muted)] border border-[var(--border-line)]'
                  }`}
                >
                  {r.l}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-4 gap-1.5 text-center">
            <div className="rounded-xl bg-white border border-[var(--border-line)] py-2 px-1">
              <div className="text-sm font-bold text-[#2a241c] tabular-nums">{analytics.totalQuests}</div>
              <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">Σ 總計任務</div>
            </div>
            <div className="rounded-xl bg-white border border-[var(--border-line)] py-2 px-1">
              <div className="text-sm font-bold text-[var(--accent-dark)] tabular-nums">{analytics.avgPerDay}</div>
              <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">D 平均每天</div>
            </div>
            <div className="rounded-xl bg-white border border-[var(--border-line)] py-2 px-1">
              <div className="text-sm font-bold text-rose-700 tabular-nums">{analytics.activeQuests}</div>
              <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">✕ 未完成</div>
            </div>
            <div className="rounded-xl bg-white border border-[var(--border-line)] py-2 px-1">
              <div className="text-sm font-bold text-emerald-700 tabular-nums">{analytics.completionRate}%</div>
              <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">% 完成率</div>
            </div>
          </div>
          <div className="flex flex-wrap justify-between gap-1 text-[10px] citadel-sans text-[var(--ink-muted)] pt-1 border-t border-[var(--border-line)]/70">
            <span>😊 心情 {analytics.moodCount} 筆</span>
            <span>🍽️ 飲食 {analytics.dietCount} 天</span>
            <span>💰 記帳 {analytics.ledgerCount} 筆</span>
            <span>🏮 專注 {state.pomodoroCount} 輪</span>
          </div>
        </div>
      )}

      {/* 1. 心情日記（5色情緒球 ＋ 文字 ＋ 圖片） */}
      {life.moduleToggles.mood && (
        <div className="citadel-panel space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--gold-dark)]">😊 心情日記（{activeDate}）</span>
            <button
              type="button"
              onClick={() => {
                setMoodLevel(savedMood?.level ?? 4);
                setMoodText(savedMood?.text ?? '');
                setMoodPhoto(savedMood?.photoDataUrl);
                setMoodEditorOpen((v) => !v);
              }}
              className="text-[10.5px] citadel-sans font-bold text-[var(--accent-dark)] cursor-pointer"
            >
              {moodEditorOpen ? '收合 ▴' : savedMood ? '編輯 ✎' : '＋ 記錄心情'}
            </button>
          </div>

          {!moodEditorOpen ? (
            <button
              type="button"
              onClick={() => setMoodEditorOpen(true)}
              className="w-full rounded-xl border border-[var(--border-line)] bg-[#fffef9] p-2.5 flex items-center gap-3 text-left cursor-pointer hover:border-[var(--accent)]"
            >
              <span
                className="w-11 h-11 rounded-full flex items-center justify-center text-2xl shrink-0"
                style={{ backgroundColor: savedMood ? currentMoodMeta.bg : '#f1f5f9' }}
              >
                {savedMood ? currentMoodMeta.glyph : '＋'}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-[#2a241c]">
                  {savedMood ? `${currentMoodMeta.label} · ${activeDate}` : '寫點什麼，記錄此刻心情… (+15 XP)'}
                </div>
                {savedMood?.text && (
                  <p className="text-[11px] citadel-sans text-[var(--ink-muted)] leading-snug break-words mt-0.5">
                    「{savedMood.text}」
                  </p>
                )}
              </div>
              {savedMood?.photoDataUrl && (
                <img
                  src={savedMood.photoDataUrl}
                  alt="心情照片"
                  className="w-10 h-10 rounded-lg object-cover border border-[var(--gold)] shrink-0"
                />
              )}
            </button>
          ) : (
            <div className="space-y-2 pt-1 border-t border-[var(--border-line)]">
              <div className="grid grid-cols-5 gap-1.5">
                {MOOD_META.map((m) => (
                  <button
                    key={m.level}
                    type="button"
                    onClick={() => setMoodLevel(m.level)}
                    className={`rounded-xl py-2 flex flex-col items-center border-2 cursor-pointer transition ${
                      moodLevel === m.level ? 'scale-105 shadow-sm' : 'opacity-65'
                    }`}
                    style={{
                      backgroundColor: m.bg,
                      borderColor: moodLevel === m.level ? m.color : 'transparent',
                    }}
                  >
                    <span className="text-xl leading-none">{m.glyph}</span>
                    <span className="text-[9.5px] citadel-sans font-bold mt-1" style={{ color: m.color }}>
                      {m.label}
                    </span>
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={moodText}
                onChange={(e) => setMoodText(e.target.value)}
                placeholder="寫點什麼…今天發生了什麼觸動你的事？"
                className="citadel-textarea !text-xs"
              />
              <div className="flex items-center justify-between gap-2">
                <label className="px-2.5 py-1 rounded-lg border border-[var(--border-line)] bg-white text-[10.5px] citadel-sans font-bold text-[var(--accent-dark)] cursor-pointer">
                  📷 添加圖片
                  <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                </label>
                {moodPhoto && (
                  <div className="flex items-center gap-1.5">
                    <img src={moodPhoto} alt="預覽" className="w-8 h-8 rounded object-cover border" />
                    <button
                      type="button"
                      onClick={() => setMoodPhoto(undefined)}
                      className="text-[10px] text-rose-700 underline cursor-pointer"
                    >
                      移除
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onUpsertMood({ dateKey: activeDate, level: moodLevel, text: moodText, photoDataUrl: moodPhoto });
                    setMoodEditorOpen(false);
                  }}
                  className="citadel-btn-accent !px-4 !py-1.5 !text-xs"
                >
                  ✓ 儲存心情
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. 飲食記錄（好/正常/不健康 ＋ 吃早飯了嗎開關 ＋ 早/午/晚/其他） */}
      {life.moduleToggles.diet && (
        <div className="citadel-panel space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--gold-dark)]">🍽️ 飲食記錄（{activeDate}）</span>
            <button
              type="button"
              onClick={() => setDietEditorOpen((v) => !v)}
              className="text-[10.5px] citadel-sans font-bold text-[var(--accent-dark)] cursor-pointer"
            >
              {dietEditorOpen ? '收合 ▴' : '記錄三餐 ✎'}
            </button>
          </div>

          {!dietEditorOpen ? (
            <button
              type="button"
              onClick={() => setDietEditorOpen(true)}
              className="w-full grid grid-cols-3 gap-1.5 text-center cursor-pointer"
            >
              {[
                { label: '早', val: savedDiet?.breakfast },
                { label: '中', val: savedDiet?.lunch },
                { label: '晚', val: savedDiet?.dinner },
              ].map((m) => (
                <div
                  key={m.label}
                  className={`rounded-xl border py-2 px-1.5 ${
                    m.val ? 'border-emerald-500/60 bg-emerald-50/60' : 'border-dashed border-[var(--border-line)] bg-[#fffef9]'
                  }`}
                >
                  <div className="text-[11px] font-bold text-[#2a241c] leading-snug break-words">
                    {m.val || '尚未記錄'}
                  </div>
                  <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)] mt-0.5">{m.label}</div>
                </div>
              ))}
            </button>
          ) : (
            <div className="space-y-2 pt-1 border-t border-[var(--border-line)]">
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'good', label: '🟢 好', cls: 'border-emerald-600 bg-emerald-50 text-emerald-900' },
                    { id: 'normal', label: '🟡 正常', cls: 'border-amber-500 bg-amber-50 text-amber-900' },
                    { id: 'unhealthy', label: '🔴 不健康', cls: 'border-rose-600 bg-rose-50 text-rose-900' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setDietRating(r.id)}
                    className={`py-1.5 rounded-xl border text-xs citadel-sans font-bold cursor-pointer ${
                      dietRating === r.id ? r.cls : 'border-[var(--border-line)] bg-white text-[var(--ink-muted)]'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              <label className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#fffef9] border border-[var(--border-line)] text-xs cursor-pointer">
                <span className="font-bold text-[#2a241c]">☀️ 吃早飯了嗎？</span>
                <input
                  type="checkbox"
                  checked={ateBreakfast}
                  onChange={(e) => setAteBreakfast(e.target.checked)}
                  className="accent-[var(--accent-dark)] w-4 h-4"
                />
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={breakfast}
                  onChange={(e) => setBreakfast(e.target.value)}
                  placeholder="早飯內容…"
                  className="citadel-input !py-1.5 !text-xs"
                />
                <input
                  type="text"
                  value={lunch}
                  onChange={(e) => setLunch(e.target.value)}
                  placeholder="午飯內容…"
                  className="citadel-input !py-1.5 !text-xs"
                />
                <input
                  type="text"
                  value={dinner}
                  onChange={(e) => setDinner(e.target.value)}
                  placeholder="晚飯內容…"
                  className="citadel-input !py-1.5 !text-xs"
                />
                <input
                  type="text"
                  value={otherMeal}
                  onChange={(e) => setOtherMeal(e.target.value)}
                  placeholder="點心／飲品…"
                  className="citadel-input !py-1.5 !text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  onUpsertDiet({
                    dateKey: activeDate,
                    rating: dietRating,
                    ateBreakfast,
                    breakfast,
                    lunch,
                    dinner,
                    other: otherMeal,
                  });
                  setDietEditorOpen(false);
                }}
                className="citadel-btn-primary !py-2 !text-xs"
              >
                ✓ 儲存今日飲食 (+15 XP · +1 VIT)
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3. 記帳本（支出/收入 ＋ 內建加減計算機鍵盤 ＋ 分類網格 ＋ 本月結餘） */}
      {life.moduleToggles.ledger && (
        <div className="citadel-panel space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-[var(--gold-dark)]">💰 記帳本（{monthPrefix}）</span>
              <div className="text-[10px] citadel-sans text-[var(--ink-muted)] tabular-nums">
                支出 ${ledgerSummary.expense} · 收入 ${ledgerSummary.income} · 結餘{' '}
                <strong className={ledgerSummary.balance >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                  ${ledgerSummary.balance}
                </strong>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLedgerOpen((v) => !v)}
              className="citadel-btn-accent !px-2.5 !py-1 !text-[11px] shrink-0"
            >
              {ledgerOpen ? '收合' : '＋ 記一筆'}
            </button>
          </div>

          {ledgerOpen && (
            <div className="space-y-2 pt-2 border-t border-[var(--border-line)]">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setLedgerType('expense');
                    setLedgerCategory(EXPENSE_CATEGORIES[0]!.id);
                  }}
                  className={`py-1.5 rounded-lg text-xs citadel-sans font-bold border cursor-pointer ${
                    ledgerType === 'expense'
                      ? 'bg-rose-700 text-white border-rose-800'
                      : 'bg-white text-[var(--ink-muted)] border-[var(--border-line)]'
                  }`}
                >
                  💸 支出
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLedgerType('income');
                    setLedgerCategory(INCOME_CATEGORIES[0]!.id);
                  }}
                  className={`py-1.5 rounded-lg text-xs citadel-sans font-bold border cursor-pointer ${
                    ledgerType === 'income'
                      ? 'bg-emerald-700 text-white border-emerald-800'
                      : 'bg-white text-[var(--ink-muted)] border-[var(--border-line)]'
                  }`}
                >
                  💎 收入
                </button>
              </div>

              {/* 金額算式顯示 ＋ 備註 ＋ 帳戶 */}
              <div className="rounded-xl border border-[var(--gold)] bg-[#fffef9] p-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] citadel-sans font-bold text-[var(--ink-muted)]">
                    金額（支援 + / - 計算）
                  </span>
                  <span className="text-xl font-bold tabular-nums text-[#2a241c]">${calcExpr}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={ledgerNote}
                    onChange={(e) => setLedgerNote(e.target.value)}
                    placeholder="備註（如：午餐便當）"
                    className="citadel-input !py-1 !text-xs"
                  />
                  <select
                    value={ledgerAccount}
                    onChange={(e) => setLedgerAccount(e.target.value)}
                    aria-label="選擇記帳帳戶"
                    className="citadel-input !py-1 !text-xs"
                  >
                    {LEDGER_ACCOUNTS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 類別圖示網格 */}
              <div className="grid grid-cols-4 gap-1">
                {activeCategories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setLedgerCategory(c.id)}
                    className={`rounded-lg py-1.5 px-1 text-center border cursor-pointer ${
                      ledgerCategory === c.id
                        ? 'border-[var(--accent)] bg-[#e6f7fa] text-[#005e70] font-bold'
                        : 'border-[var(--border-line)] bg-white text-[var(--ink-muted)]'
                    }`}
                  >
                    <div className="text-sm leading-none">{c.glyph}</div>
                    <div className="text-[9.5px] citadel-sans mt-0.5">{c.label}</div>
                  </button>
                ))}
              </div>

              {/* 內建計算機鍵盤 */}
              <div className="grid grid-cols-4 gap-1">
                {['1', '2', '3', 'BACK', '4', '5', '6', '+', '7', '8', '9', '-', '.', '0', '=', 'DONE'].map(
                  (k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => (k === 'DONE' ? handleCommitLedger() : handleCalcKey(k))}
                      className={`py-2 rounded-lg text-xs citadel-sans font-bold border cursor-pointer ${
                        k === 'DONE'
                          ? 'bg-[#006f85] text-white border-[#005566]'
                          : k === '+' || k === '-' || k === '=' || k === 'BACK'
                            ? 'bg-[#efe5cf] text-[#2a241c] border-[var(--gold)]'
                            : 'bg-white text-[#2a241c] border-[var(--border-line)]'
                      }`}
                    >
                      {k === 'BACK' ? '⌫' : k === 'DONE' ? '完成' : k}
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {life.ledger.length > 0 && (
            <div className="space-y-1 max-h-36 overflow-y-auto">
              {life.ledger.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[var(--border-line)] bg-[#fffef9] px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-[#2a241c]">{item.category}</span>
                    {item.note && (
                      <span className="text-[10.5px] citadel-sans text-[var(--ink-muted)] ml-1.5">
                        {item.note}
                      </span>
                    )}
                    <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">
                      {item.dateKey} · {item.account}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`font-bold tabular-nums ${
                        item.type === 'expense' ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {item.type === 'expense' ? '-' : '+'}${item.amount}
                    </span>
                    {!isLayoutLocked && <SafeDeleteButton onConfirm={() => onDeleteLedger(item.id)} />}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. 目標進度追蹤（點擊展開 +1 / +5 / +10 / 手動更新 / 🏮番茄鐘 / ⏱️正計時！） */}
      {life.moduleToggles.goals && (
        <div className="citadel-panel space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--gold-dark)]">🎯 目標進度追蹤（直連秩序燈）</span>
            <span className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">點擊目標彈出 +1/+5/+10/計時</span>
          </div>

          <div className="flex gap-1.5">
            <input
              type="text"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="新增數值目標（如：閱讀《原子習慣》、練題 100 題）…"
              className="citadel-input flex-1 !py-1.5 !text-xs"
            />
            <input
              type="number"
              min={1}
              value={goalTarget}
              onChange={(e) => setGoalTarget(e.target.value)}
              aria-label="目標數值"
              className="citadel-input !w-16 !py-1.5 !text-xs tabular-nums"
            />
            <input
              type="text"
              value={goalUnit}
              onChange={(e) => setGoalUnit(e.target.value)}
              aria-label="單位"
              className="citadel-input !w-12 !py-1.5 !text-xs"
            />
            <button
              type="button"
              onClick={() => setShowGoalSchedule((v) => !v)}
              className={`px-2 py-1.5 rounded-lg border text-[10px] citadel-sans font-bold cursor-pointer shrink-0 ${
                showGoalSchedule
                  ? 'border-[var(--accent-dark)] bg-[#e6f7fa] text-[#005e70]'
                  : 'border-[var(--border-line)] bg-white text-[var(--ink-muted)]'
              }`}
              title="設定里程碑循環／重複／觸發時間／提醒"
            >
              ⏱️
            </button>
            <button
              type="button"
              disabled={!goalTitle.trim()}
              onClick={() => {
                onAddGoal({
                  title: goalTitle,
                  target: Number(goalTarget) || 100,
                  unit: goalUnit || '次',
                  schedule: showGoalSchedule ? goalSchedule : undefined,
                });
                setGoalTitle('');
                setShowGoalSchedule(false);
              }}
              className="citadel-btn-accent !px-2.5 !py-1.5 !text-xs shrink-0 disabled:opacity-40"
            >
              ＋
            </button>
          </div>

          {showGoalSchedule && (
            <ScheduleConfigEditor value={goalSchedule} onChange={setGoalSchedule} compact />
          )}

          {life.goals.length === 0 ? (
            <div className="text-[11px] citadel-sans text-[var(--ink-muted)] text-center py-2">
              尚無進度目標，建立一個後即可一鍵 +1/+5/+10 或啟動秩序番茄鐘／正計時！
            </div>
          ) : (
            <div className="space-y-1.5">
              {life.goals.map((g) => {
                const pct = Math.min(100, Math.round((g.current / Math.max(1, g.target)) * 100));
                const menuOpen = goalMenuId === g.id;
                return (
                  <div key={g.id} className="rounded-xl border border-[var(--border-line)] bg-[#fffef9] p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setGoalMenuId(menuOpen ? null : g.id);
                          setManualGoalVal(String(g.current));
                        }}
                        className="flex-1 text-left min-w-0 cursor-pointer"
                      >
                        <div className="text-xs font-bold text-[#2a241c] leading-snug break-words">{g.title}</div>
                        <div className="text-[10px] citadel-sans text-[var(--ink-muted)] tabular-nums">
                          {g.current} / {g.target} {g.unit} ({pct}%)
                          {g.focusMinutes > 0 ? ` · 🏮 已專注 ${g.focusMinutes} 分` : ''}
                        </div>
                        {g.schedule && (
                          <div className="text-[9.5px] citadel-sans text-[var(--accent-dark)] leading-snug break-words">
                            {formatScheduleBadge(g.schedule)}
                          </div>
                        )}
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setGoalMenuId(menuOpen ? null : g.id)}
                          className="px-2 py-1 rounded-lg bg-[#e6f7fa] border border-[var(--accent)] text-[10px] citadel-sans font-bold text-[#005e70] cursor-pointer"
                        >
                          {menuOpen ? '收合' : '推進 ▾'}
                        </button>
                        {!isLayoutLocked && <SafeDeleteButton onConfirm={() => onDeleteGoal(g.id)} />}
                      </div>
                    </div>

                    <div className="w-full h-2 rounded-full bg-[#e9dfca] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: life.accentColor || '#00829c' }}
                      />
                    </div>

                    {/* 目標快捷推進選單：+1 / +5 / +10 / 手動更新 / 番茄鐘 / 正計時 */}
                    {menuOpen && (
                      <div className="pt-1.5 border-t border-[var(--border-line)] space-y-1.5">
                        <div className="grid grid-cols-3 gap-1">
                          {([1, 5, 10] as const).map((step) => (
                            <button
                              key={step}
                              type="button"
                              onClick={() => onUpdateGoal(g.id, { delta: step })}
                              className="py-1 rounded-lg border border-[var(--gold)] bg-white hover:bg-[#faf3e0] text-xs citadel-sans font-bold text-[#2a241c] cursor-pointer"
                            >
                              進度 +{step}
                            </button>
                          ))}
                        </div>
                        <div className="flex gap-1">
                          <input
                            type="number"
                            min={0}
                            value={manualGoalVal}
                            onChange={(e) => setManualGoalVal(e.target.value)}
                            className="citadel-input flex-1 !py-1 !text-xs tabular-nums"
                            placeholder="手動輸入目前進度"
                          />
                          <button
                            type="button"
                            onClick={() => onUpdateGoal(g.id, { exact: Number(manualGoalVal) || 0 })}
                            className="px-2.5 py-1 rounded-lg border border-[var(--gold-dark)] bg-[#fff7df] text-[11px] citadel-sans font-bold text-[#8f6b28] cursor-pointer"
                          >
                            手動更新
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => onLaunchLampForGoal(g.id, 'pomodoro')}
                            className="py-1.5 rounded-lg bg-[#1e3a8a] text-[#fef3c7] text-[11px] citadel-sans font-bold cursor-pointer"
                          >
                            🏮 啟動秩序番茄鐘
                          </button>
                          <button
                            type="button"
                            onClick={() => onLaunchLampForGoal(g.id, 'stopwatch')}
                            className="py-1.5 rounded-lg bg-[#006f85] text-white text-[11px] citadel-sans font-bold cursor-pointer"
                          >
                            ⏱️ 啟動正計時
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 5. 體重 · 睡眠 · 生理期（皆可於 ⚙️視圖 自由開關） */}
      {(life.moduleToggles.weight || life.moduleToggles.sleep || life.moduleToggles.period) && (
        <div className="citadel-panel space-y-2">
          <div className="text-xs font-bold text-[var(--gold-dark)]">
            🩺 身體與節律指標（{activeDate}）
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {life.moduleToggles.weight && (
              <label className="rounded-xl border border-[var(--border-line)] bg-[#fffef9] p-2 space-y-1">
                <span className="text-[10.5px] citadel-sans font-bold text-[var(--ink-muted)] block">
                  ⚖️ 體重 (kg)
                </span>
                <input
                  type="number"
                  step="0.1"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder={savedBody?.weightKg ? String(savedBody.weightKg) : '例如 64.5'}
                  className="citadel-input !py-1 !text-xs tabular-nums"
                />
              </label>
            )}
            {life.moduleToggles.sleep && (
              <label className="rounded-xl border border-[var(--border-line)] bg-[#fffef9] p-2 space-y-1">
                <span className="text-[10.5px] citadel-sans font-bold text-[var(--ink-muted)] block">
                  🌙 睡眠時數 (hr)
                </span>
                <input
                  type="number"
                  step="0.5"
                  value={sleepInput}
                  onChange={(e) => setSleepInput(e.target.value)}
                  placeholder={savedBody?.sleepHours ? String(savedBody.sleepHours) : '例如 7.5'}
                  className="citadel-input !py-1 !text-xs tabular-nums"
                />
              </label>
            )}
          </div>
          {life.moduleToggles.sleep && (
            <label className="flex items-center justify-between text-xs citadel-sans px-1 cursor-pointer">
              <span className="text-[var(--ink-muted)]">🦉 昨晚是否熬夜？</span>
              <input
                type="checkbox"
                checked={stayedUpLate}
                onChange={(e) => setStayedUpLate(e.target.checked)}
                className="accent-rose-600"
              />
            </label>
          )}
          {life.moduleToggles.period && (
            <div className="flex items-center justify-between gap-2 text-xs citadel-sans">
              <span className="font-bold text-rose-800">🌸 生理期記錄：</span>
              <select
                value={periodFlow}
                onChange={(e) => setPeriodFlow(e.target.value as PeriodFlow)}
                className="citadel-input !w-auto !py-1 !text-xs"
              >
                <option value="none">無</option>
                <option value="light">少量</option>
                <option value="medium">適中</option>
                <option value="heavy">較多</option>
              </select>
            </div>
          )}
          <button
            type="button"
            onClick={() =>
              onUpsertBodyMetric({
                dateKey: activeDate,
                weightKg: weightInput ? Number(weightInput) : savedBody?.weightKg,
                sleepHours: sleepInput ? Number(sleepInput) : savedBody?.sleepHours,
                stayedUpLate,
                periodFlow: life.moduleToggles.period ? periodFlow : undefined,
              })
            }
            className="citadel-btn-ghost w-full !py-1.5 !text-xs font-bold"
          >
            💾 儲存今日身體節律 (+15 XP · +1 VIT)
          </button>
        </div>
      )}
    </div>
  );
}
