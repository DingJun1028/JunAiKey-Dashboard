import { useMemo, useState } from 'react';
import {
  getHabitCheckinDates,
  getTodayKey,
  type AddHabitOptions,
  type HabitCategory,
  type RpgAppState,
} from '../rpgStore';
import {
  createDefaultSchedule,
  formatScheduleBadge,
  type UnifiedScheduleConfig,
} from '../scheduleSpec';
import { ScheduleConfigEditor } from './ScheduleConfigEditor';
import { SafeDeleteButton } from './OmniIcons';

type HabitViewMode = 'today' | 'calendar' | 'log';

interface HabitFormationPanelProps {
  readonly state: RpgAppState;
  readonly isLayoutLocked?: boolean;
  readonly onAddHabit: (name: string, options?: AddHabitOptions) => void;
  readonly onToggleHabitDate: (habitId: string, dateKey: string, note?: string) => void;
  readonly onUpdateHabitNote: (habitId: string, dateKey: string, note: string) => void;
  readonly onRemoveHabit: (habitId: string) => void;
}

const HABIT_ICONS = ['🌱', '💧', '🏃', '📖', '🧘', '🌅', '✍️', '💪', '🥗', '🛌'] as const;
const HABIT_COLORS = ['#00829c', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#2563eb'] as const;

const HABIT_CATEGORY_LABELS: Readonly<Record<HabitCategory, string>> = {
  health: '💪 健康',
  study: '📖 學習',
  mind: '🧘 心靈',
  work: '⚡ 效率',
  life: '🌿 生活',
};

const QUICK_HABIT_TEMPLATES: readonly {
  readonly name: string;
  readonly icon: string;
  readonly color: string;
  readonly category: HabitCategory;
  readonly targetPerWeek: number;
  readonly triggerTime: string;
}[] = [
  { name: '喝水 2000ml', icon: '💧', color: '#0284c7', category: 'health', targetPerWeek: 7, triggerTime: '10:00' },
  { name: '運動 30 分鐘', icon: '🏃', color: '#10b981', category: 'health', targetPerWeek: 5, triggerTime: '18:30' },
  { name: '深度閱讀 20 分鐘', icon: '📖', color: '#8b5cf6', category: 'study', targetPerWeek: 7, triggerTime: '21:30' },
  { name: '冥想深呼吸 10 分鐘', icon: '🧘', color: '#00829c', category: 'mind', targetPerWeek: 7, triggerTime: '07:30' },
  { name: '23:30 前入睡', icon: '🛌', color: '#f59e0b', category: 'health', targetPerWeek: 7, triggerTime: '23:00' },
  { name: '寫下三件感恩小事', icon: '✍️', color: '#ec4899', category: 'mind', targetPerWeek: 7, triggerTime: '22:00' },
];

function buildLast7Days(todayKey: string): readonly { readonly key: string; readonly label: string; readonly wd: string }[] {
  const [y, m, d] = todayKey.split('-').map(Number);
  const wds = ['日', '一', '二', '三', '四', '五', '六'];
  const out: { key: string; label: string; wd: string }[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + offset));
    const yy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    out.push({
      key: `${yy}-${mm}-${dd}`,
      label: String(dt.getUTCDate()),
      wd: wds[dt.getUTCDay()] ?? '',
    });
  }
  return out;
}

export function HabitFormationPanel({
  state,
  isLayoutLocked = false,
  onAddHabit,
  onToggleHabitDate,
  onUpdateHabitNote,
  onRemoveHabit,
}: HabitFormationPanelProps) {
  const todayKey = getTodayKey();
  const last7 = useMemo(() => buildLast7Days(todayKey), [todayKey]);

  const [viewMode, setViewMode] = useState<HabitViewMode>('today');
  const [composerOpen, setComposerOpen] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<string>('🌱');
  const [color, setColor] = useState<string>(HABIT_COLORS[0]);
  const [category, setCategory] = useState<HabitCategory>('health');
  const [targetPerWeek, setTargetPerWeek] = useState<number>(7);
  const [schedule, setSchedule] = useState<UnifiedScheduleConfig>(() => createDefaultSchedule('habit'));

  // 月曆狀態
  const [calYear, setCalYear] = useState<number>(() => Number(todayKey.slice(0, 4)) || 2026);
  const [calMonth, setCalMonth] = useState<number>(() => (Number(todayKey.slice(5, 7)) || 12) - 1);
  const [calHabitFilter, setCalHabitFilter] = useState<string>('all');
  const [selectedCalDate, setSelectedCalDate] = useState<string>(todayKey);

  // 打卡心得輸入狀態
  const [editingNoteKey, setEditingNoteKey] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const habits = state.habits;
  const doneTodayCount = useMemo(
    () => habits.filter((h) => getHabitCheckinDates(h).includes(todayKey)).length,
    [habits, todayKey]
  );
  const allDoneToday = habits.length > 0 && doneTodayCount === habits.length;
  const maxStreak = useMemo(
    () => habits.reduce((acc, h) => Math.max(acc, h.bestStreak ?? h.streak), 0),
    [habits]
  );
  const totalCheckinsAll = useMemo(
    () => habits.reduce((acc, h) => acc + getHabitCheckinDates(h).length, 0),
    [habits]
  );
  const todayPct = habits.length > 0 ? Math.round((doneTodayCount / habits.length) * 100) : 0;

  // 構建月曆格子
  const monthCells = useMemo(() => {
    const firstDay = new Date(Date.UTC(calYear, calMonth, 1));
    const startWeekday = firstDay.getUTCDay();
    const daysInMonth = new Date(Date.UTC(calYear, calMonth + 1, 0)).getUTCDate();
    const cells: ({ key: string; day: number } | null)[] = [];
    for (let i = 0; i < startWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ key, day: d });
    }
    return cells;
  }, [calYear, calMonth]);

  // 打卡日誌時間軸
  const checkinTimeline = useMemo(() => {
    const entries: {
      readonly habitId: string;
      readonly habitName: string;
      readonly icon: string;
      readonly color: string;
      readonly dateKey: string;
      readonly note: string;
    }[] = [];
    for (const h of habits) {
      const dates = getHabitCheckinDates(h);
      for (const dk of dates) {
        entries.push({
          habitId: h.id,
          habitName: h.name,
          icon: h.icon || '🌱',
          color: h.color || '#00829c',
          dateKey: dk,
          note: h.checkinNotes?.[dk] ?? '',
        });
      }
    }
    return entries.sort((a, b) => b.dateKey.localeCompare(a.dateKey)).slice(0, 60);
  }, [habits]);

  const handleCreateCustom = () => {
    const clean = name.trim();
    if (!clean) return;
    onAddHabit(clean, {
      icon,
      color,
      category,
      targetPerWeek,
      reminderTime: schedule.triggerTime,
      schedule,
    });
    setName('');
    setComposerOpen(false);
  };

  const shiftMonth = (delta: number) => {
    const dt = new Date(Date.UTC(calYear, calMonth + delta, 1));
    setCalYear(dt.getUTCFullYear());
    setCalMonth(dt.getUTCMonth());
  };

  return (
    <div className="space-y-2.5">
      {/* 今日習慣進度橫幅 */}
      <div className="citadel-panel bg-gradient-to-br from-[#fffdf7] to-[#e9f7f2] border-[var(--accent)] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-[var(--ink)]">
              🌱 習慣養成＆打卡記錄（今日 {doneTodayCount}/{habits.length}）
            </div>
            <div className="text-[10px] citadel-sans text-[var(--ink-muted)] mt-0.5">
              🔥 最高連擊 <strong>{maxStreak}</strong> 天 · ✦ 累積打卡 <strong>{totalCheckinsAll}</strong> 次 · 每次打卡 +15 XP & +1 VIT
            </div>
          </div>
          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            className="citadel-btn-accent !px-2.5 !py-1 !text-[10.5px] shrink-0"
          >
            {composerOpen ? '收合' : '＋ 新習慣'}
          </button>
        </div>

        <div className="w-full h-2 rounded-full bg-[#e4dcc8] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${todayPct}%`,
              background: allDoneToday
                ? 'linear-gradient(90deg, #d97706, #f59e0b)'
                : 'linear-gradient(90deg, #00829c, #10b981)',
            }}
          />
        </div>

        {allDoneToday && (
          <div className="text-[10.5px] citadel-sans font-bold text-amber-800 bg-amber-100/80 border border-amber-400/60 rounded-lg px-2.5 py-1 text-center">
            🏆 今日全部習慣已圓滿打卡！自律之火持續燃燒中！
          </div>
        )}
      </div>

      {/* 三視圖切換：今日打卡 / 打卡月曆 / 打卡日誌 */}
      <div className="grid grid-cols-3 gap-1">
        {(
          [
            { id: 'today', label: `✅ 今日打卡 (${doneTodayCount}/${habits.length})` },
            { id: 'calendar', label: '📅 打卡月曆' },
            { id: 'log', label: `📝 打卡日誌 (${checkinTimeline.length})` },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setViewMode(m.id)}
            className={`citadel-tab-btn !text-[10.5px] !px-1 ${viewMode === m.id ? 'active' : ''}`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* 新建習慣表單（含快速模板 ＋ 統一排程規則編輯器） */}
      {composerOpen && (
        <div className="citadel-panel space-y-2 border-[var(--gold)]">
          <div className="text-[10.5px] citadel-sans font-bold text-[var(--gold-dark)]">
            ⚡ 一鍵套用熱門習慣模板：
          </div>
          <div className="flex flex-wrap gap-1">
            {QUICK_HABIT_TEMPLATES.map((tpl) => (
              <button
                key={tpl.name}
                type="button"
                onClick={() => {
                  onAddHabit(tpl.name, {
                    icon: tpl.icon,
                    color: tpl.color,
                    category: tpl.category,
                    targetPerWeek: tpl.targetPerWeek,
                    reminderTime: tpl.triggerTime,
                    schedule: {
                      mode: 'repeat',
                      repeatRule: tpl.targetPerWeek === 5 ? 'weekdays' : 'daily',
                      triggerTime: tpl.triggerTime,
                      reminderEnabled: true,
                    },
                  });
                  setComposerOpen(false);
                }}
                className="px-2 py-1 rounded-full border border-[var(--border-line)] bg-[#fffdf7] hover:bg-[#e9f7f9] text-[10px] citadel-sans font-bold text-[var(--ink)] cursor-pointer"
              >
                {tpl.icon} {tpl.name}
              </button>
            ))}
          </div>

          <div className="border-t border-[var(--border-line)]/70 pt-2 space-y-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateCustom()}
              placeholder="自訂習慣名稱（例：每日英文聽力 15 分鐘）..."
              className="citadel-input !text-xs"
            />

            <div className="flex items-center gap-1 flex-wrap">
              {HABIT_ICONS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setIcon(em)}
                  className={`w-7 h-7 rounded-lg border text-sm cursor-pointer ${
                    icon === em ? 'border-[var(--accent-dark)] bg-[#e6f7fa] scale-105' : 'border-[var(--border-line)] bg-white'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1">
                {HABIT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setColor(hex)}
                    aria-label={`選擇顏色 ${hex}`}
                    className={`w-5 h-5 rounded-full cursor-pointer border-2 ${
                      color === hex ? 'border-[#2a241c] scale-110' : 'border-white'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as HabitCategory)}
                  aria-label="習慣分類"
                  className="citadel-select !py-1 !text-[10.5px]"
                >
                  {(Object.keys(HABIT_CATEGORY_LABELS) as HabitCategory[]).map((k) => (
                    <option key={k} value={k}>
                      {HABIT_CATEGORY_LABELS[k]}
                    </option>
                  ))}
                </select>
                <select
                  value={targetPerWeek}
                  onChange={(e) => setTargetPerWeek(Number(e.target.value))}
                  aria-label="每週目標天數"
                  className="citadel-select !py-1 !text-[10.5px]"
                >
                  <option value={7}>每週 7 天</option>
                  <option value={5}>每週 5 天</option>
                  <option value={3}>每週 3 天</option>
                </select>
              </div>
            </div>

            <ScheduleConfigEditor value={schedule} onChange={setSchedule} compact />

            <button
              type="button"
              onClick={handleCreateCustom}
              disabled={!name.trim()}
              className="citadel-btn-primary !py-2 !text-xs disabled:opacity-45"
            >
              🌱 建立習慣並啟用打卡追蹤
            </button>
          </div>
        </div>
      )}

      {/* 視圖 1：今日打卡卡片清單 ＋ 7日點陣 */}
      {viewMode === 'today' && (
        <div className="space-y-2">
          {habits.length === 0 ? (
            <div className="citadel-panel text-center py-5 space-y-2">
              <div className="text-2xl">🌱</div>
              <div className="text-xs citadel-sans text-[var(--ink-muted)]">
                尚未建立習慣，點擊上方「＋ 新習慣」或套用模板開始你的 21 天養成計畫！
              </div>
            </div>
          ) : (
            habits.map((h) => {
              const dates = getHabitCheckinDates(h);
              const doneToday = dates.includes(todayKey);
              const accent = h.color || '#00829c';
              const schedBadge = formatScheduleBadge(h.schedule);
              const weekDone = last7.filter((d) => dates.includes(d.key)).length;
              const weekTarget = h.targetPerWeek ?? 7;

              return (
                <div
                  key={h.id}
                  className="citadel-panel space-y-2 transition"
                  style={{ borderLeft: `4px solid ${accent}` }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 border"
                        style={{ backgroundColor: `${accent}18`, borderColor: `${accent}55` }}
                      >
                        {h.icon || '🌱'}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--ink)] truncate">{h.name}</div>
                        <div className="text-[10px] citadel-sans text-[var(--ink-muted)] flex flex-wrap gap-x-1.5 gap-y-0.5 mt-0.5">
                          <span className="font-bold text-amber-700">🔥 連擊 {h.streak} 天</span>
                          <span>最高 {h.bestStreak ?? h.streak} 天</span>
                          <span>近7日 {weekDone}/{weekTarget}</span>
                          <span>總 {dates.length} 次</span>
                        </div>
                        {schedBadge && (
                          <div className="text-[9.5px] citadel-sans text-[var(--accent-dark)] mt-0.5 truncate">
                            {schedBadge}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleHabitDate(h.id, todayKey)}
                        className={`px-3 py-1.5 rounded-full text-xs citadel-sans font-bold cursor-pointer transition border ${
                          doneToday
                            ? 'text-white border-transparent shadow-sm'
                            : 'bg-[#fffdf7] text-[var(--ink)] border-[var(--gold-dark)] hover:bg-[#f6edda]'
                        }`}
                        style={doneToday ? { backgroundColor: accent } : undefined}
                      >
                        {doneToday ? '✓ 已打卡' : '打卡'}
                      </button>
                      {!isLayoutLocked && (
                        <SafeDeleteButton onConfirm={() => onRemoveHabit(h.id)} />
                      )}
                    </div>
                  </div>

                  {/* 近 7 日可互動補卡／打卡點陣列 */}
                  <div className="grid grid-cols-7 gap-1 pt-1 border-t border-[var(--border-line)]/50">
                    {last7.map((day) => {
                      const checked = dates.includes(day.key);
                      const isToday = day.key === todayKey;
                      return (
                        <button
                          key={day.key}
                          type="button"
                          onClick={() => onToggleHabitDate(h.id, day.key)}
                          title={`${h.name} · ${day.key}（${checked ? '已打卡，點擊可取消' : '點擊立即補卡/打卡'}）`}
                          className={`rounded-lg py-1 text-center cursor-pointer transition border ${
                            checked
                              ? 'text-white border-transparent font-bold'
                              : isToday
                                ? 'border-[var(--gold-dark)] bg-[#fff9e8] text-[var(--ink)]'
                                : 'border-[var(--border-line)]/60 bg-white/70 text-[var(--ink-muted)]'
                          }`}
                          style={checked ? { backgroundColor: accent } : undefined}
                        >
                          <div className="text-[8.5px] citadel-sans leading-none">{day.wd}</div>
                          <div className="text-[10px] citadel-sans leading-tight mt-0.5">
                            {checked ? '✓' : day.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 視圖 2：打卡記錄月曆熱力圖（全部習慣或單一習慣，支援點擊補卡） */}
      {viewMode === 'calendar' && (
        <div className="citadel-panel space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="citadel-btn-ghost !px-2 !py-1 !text-xs"
            >
              ‹ 上月
            </button>
            <div className="text-xs font-bold text-[var(--ink)]">
              📅 {calYear} 年 {calMonth + 1} 月打卡熱力圖
            </div>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="citadel-btn-ghost !px-2 !py-1 !text-xs"
            >
              下月 ›
            </button>
          </div>

          <div className="flex gap-1 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setCalHabitFilter('all')}
              className={`px-2 py-1 rounded-full text-[10px] citadel-sans font-bold shrink-0 cursor-pointer border ${
                calHabitFilter === 'all'
                  ? 'bg-[#2a241c] text-[#ebd49a] border-[#2a241c]'
                  : 'bg-white text-[var(--ink-muted)] border-[var(--border-line)]'
              }`}
            >
              全部習慣熱力
            </button>
            {habits.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => setCalHabitFilter(h.id)}
                className={`px-2 py-1 rounded-full text-[10px] citadel-sans font-bold shrink-0 cursor-pointer border ${
                  calHabitFilter === h.id
                    ? 'bg-[#00829c] text-white border-[#00829c]'
                    : 'bg-white text-[var(--ink-muted)] border-[var(--border-line)]'
                }`}
              >
                {h.icon || '🌱'} {h.name.slice(0, 8)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[9.5px] citadel-sans font-bold text-[var(--ink-muted)]">
            {['日', '一', '二', '三', '四', '五', '六'].map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {monthCells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} className="h-9" />;
              const targetList =
                calHabitFilter === 'all'
                  ? habits
                  : habits.filter((h) => h.id === calHabitFilter);
              const doneCnt = targetList.filter((h) =>
                getHabitCheckinDates(h).includes(cell.key)
              ).length;
              const ratio = targetList.length > 0 ? doneCnt / targetList.length : 0;
              const isSelected = cell.key === selectedCalDate;
              const isToday = cell.key === todayKey;

              const bgClass =
                ratio >= 1 && targetList.length > 0
                  ? 'bg-emerald-600 text-white font-bold'
                  : ratio >= 0.5
                    ? 'bg-teal-500/80 text-white font-bold'
                    : ratio > 0
                      ? 'bg-sky-200 text-sky-950 font-bold'
                      : 'bg-[#faf5e8] text-[var(--ink-muted)]';

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => {
                    setSelectedCalDate(cell.key);
                    if (calHabitFilter !== 'all') {
                      onToggleHabitDate(calHabitFilter, cell.key);
                    }
                  }}
                  className={`h-9 rounded-lg text-[10.5px] citadel-sans flex flex-col items-center justify-center cursor-pointer transition border ${bgClass} ${
                    isSelected
                      ? 'ring-2 ring-[var(--gold-dark)] border-[#2a241c]'
                      : isToday
                        ? 'border-[var(--accent-dark)]'
                        : 'border-transparent'
                  }`}
                >
                  <span className="leading-none">{cell.day}</span>
                  {doneCnt > 0 && (
                    <span className="text-[8px] leading-none mt-0.5">
                      {ratio >= 1 ? '★' : `${doneCnt}/${targetList.length}`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* 選定日期的打卡明細與快速補卡 */}
          <div className="rounded-xl border border-[var(--border-line)] bg-[#fffdf7] p-2.5 space-y-1.5">
            <div className="text-[11px] font-bold text-[var(--gold-dark)]">
              📌 {selectedCalDate} 打卡詳情（點擊可補卡／切換）
            </div>
            {habits.length === 0 ? (
              <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)]">尚無習慣</div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {habits.map((h) => {
                  const checked = getHabitCheckinDates(h).includes(selectedCalDate);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => onToggleHabitDate(h.id, selectedCalDate)}
                      className={`px-2 py-1 rounded-lg border text-[10.5px] citadel-sans font-bold cursor-pointer ${
                        checked
                          ? 'bg-emerald-600 text-white border-emerald-700'
                          : 'bg-white text-[var(--ink-muted)] border-[var(--border-line)]'
                      }`}
                    >
                      {checked ? '✓' : '○'} {h.icon || '🌱'} {h.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 視圖 3：打卡記錄時間軸與心得日誌 */}
      {viewMode === 'log' && (
        <div className="space-y-1.5">
          {checkinTimeline.length === 0 ? (
            <div className="citadel-panel text-center py-5 text-xs citadel-sans text-[var(--ink-muted)]">
              尚無打卡記錄，回到「✅ 今日打卡」蓋下你的第一枚自律印章吧！
            </div>
          ) : (
            checkinTimeline.map((item) => {
              const rowKey = `${item.habitId}::${item.dateKey}`;
              const isEditing = editingNoteKey === rowKey;
              return (
                <div
                  key={rowKey}
                  className="citadel-panel !py-2 space-y-1"
                  style={{ borderLeft: `3px solid ${item.color}` }}
                >
                  <div className="flex items-center justify-between gap-2 text-xs citadel-sans">
                    <span className="font-bold text-[var(--ink)] truncate">
                      {item.icon} {item.habitName}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-bold text-[var(--accent-dark)] tabular-nums">
                        {item.dateKey}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteKey(isEditing ? null : rowKey);
                          setNoteDraft(item.note);
                        }}
                        className="text-[10px] text-[var(--gold-dark)] underline cursor-pointer"
                      >
                        {item.note ? '編輯心得' : '＋ 寫心得'}
                      </button>
                    </div>
                  </div>
                  {item.note && !isEditing && (
                    <div className="text-[11px] citadel-sans text-[var(--ink-muted)] bg-[#faf5e8] rounded-lg px-2 py-1">
                      「{item.note}」
                    </div>
                  )}
                  {isEditing && (
                    <div className="flex gap-1 pt-1">
                      <input
                        type="text"
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            onUpdateHabitNote(item.habitId, item.dateKey, noteDraft);
                            setEditingNoteKey(null);
                          }
                        }}
                        placeholder="記下這次打卡的體感或收穫…"
                        className="citadel-input !py-1 !text-xs flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateHabitNote(item.habitId, item.dateKey, noteDraft);
                          setEditingNoteKey(null);
                        }}
                        className="citadel-btn-accent !px-2.5 !py-1 !text-[10.5px] shrink-0"
                      >
                        儲存
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
