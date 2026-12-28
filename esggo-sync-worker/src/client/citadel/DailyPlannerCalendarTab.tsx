import { useEffect, useMemo, useState } from 'react';
import type { OmniElementId } from '../rpgCatalog';
import { getTodayKey, type RpgAppState } from '../rpgStore';
import { getSystemModuleArtifactByKey } from '../tcgRealityCatalog';
import { isSystemModuleActive } from '../tcgRealityEngine';
import { extractActionablesFromNote } from '../omniWriterEngine';
import {
  createDefaultSchedule,
  formatScheduleBadge,
  type UnifiedScheduleConfig,
} from '../scheduleSpec';
import { ScheduleConfigEditor } from './ScheduleConfigEditor';
import { OmniWritingStudio } from './OmniWritingStudio';
import { LongPressZoomCard } from './CardZoomLightbox';
import { SafeDeleteButton } from './OmniIcons';

interface DailyPlannerCalendarTabProps {
  readonly state: RpgAppState;
  readonly isLayoutLocked: boolean;
  readonly onSaveDailyNote: (payload: {
    dateKey: string;
    title: string;
    content: string;
    originalText?: string;
    tags: readonly string[];
    mood?: string;
  }) => void;
  readonly onPromoteDailyToOmniNote: (draft: {
    title: string;
    summary: string;
    snippets: string[];
    rawText: string;
    tags: string[];
    elementId: OmniElementId;
  }) => void;
  readonly onPromoteDailyToChronicle: (payload: {
    env: string;
    highlight: string;
    lesson: string;
    release: string;
  }) => void;
  readonly onAddCalendarItem: (payload: {
    dateKey: string;
    kind: 'event' | 'todo';
    title: string;
    time?: string;
    quadrant?: 'q1' | 'q2' | 'q3' | 'q4';
    schedule?: UnifiedScheduleConfig;
  }) => void;
  readonly onToggleCalendarItem: (itemId: string) => void;
  readonly onDeleteCalendarItem: (itemId: string) => void;
  readonly onPromoteCalendarToQuest: (itemId: string) => void;
  readonly onAddReminder: (payload: {
    title: string;
    dateKey: string;
    time: string;
    repeat: 'none' | 'daily' | 'weekly';
  }) => void;
  readonly onToggleReminderDone: (reminderId: string) => void;
  readonly onSnoozeReminder: (reminderId: string, minutes?: number) => void;
  readonly onDeleteReminder: (reminderId: string) => void;
  readonly onOpenModuleEquip: () => void;
  readonly onShowToast: (msg: string) => void;
}

const WEEKDAY_LABELS = ['日', '一', '二', '三', '四', '五', '六'] as const;
const MOOD_CHIPS = ['✨ 心流', '🔥 衝刺', '🌿 平靜', '🧠 思考', '🌙 疲憊'] as const;

function formatDateKey(year: number, month0: number, day: number): string {
  return `${year}-${String(month0 + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function DailyPlannerCalendarTab({
  state,
  isLayoutLocked,
  onSaveDailyNote,
  onPromoteDailyToOmniNote,
  onPromoteDailyToChronicle,
  onAddCalendarItem,
  onToggleCalendarItem,
  onDeleteCalendarItem,
  onPromoteCalendarToQuest,
  onAddReminder,
  onToggleReminderDone,
  onSnoozeReminder,
  onDeleteReminder,
  onOpenModuleEquip,
  onShowToast,
}: DailyPlannerCalendarTabProps) {
  const calendarUnlocked = isSystemModuleActive(state, 'daily_calendar');
  const reminderUnlocked = isSystemModuleActive(state, 'smart_reminder');
  const aiWriterUnlocked = isSystemModuleActive(state, 'ai_writer');

  const todayKey = getTodayKey();
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [viewYear, setViewYear] = useState<number>(() => Number(todayKey.slice(0, 4)) || 2026);
  const [viewMonth0, setViewMonth0] = useState<number>(() => (Number(todayKey.slice(5, 7)) || 12) - 1);

  // 當日每日筆記草稿
  const savedDaily = state.dailyNotes?.[selectedDate];
  const [noteTitle, setNoteTitle] = useState(savedDaily?.title ?? `${selectedDate} 每日筆記`);
  const [noteContent, setNoteContent] = useState(savedDaily?.content ?? '');
  const [noteOriginal, setNoteOriginal] = useState(savedDaily?.originalText ?? '');
  const [noteTags, setNoteTags] = useState<string[]>(
    savedDaily?.tags ? [...savedDaily.tags] : ['#每日筆記']
  );
  const [noteMood, setNoteMood] = useState<string>(savedDaily?.mood ?? '✨ 心流');

  // 當日活動 / 待辦輸入（含單次/重複/循環/觸發時間/有無提醒規則）
  const [itemKind, setItemKind] = useState<'event' | 'todo'>('event');
  const [itemTitle, setItemTitle] = useState('');
  const [itemTime, setItemTime] = useState('10:00');
  const [itemQuadrant, setItemQuadrant] = useState<'q1' | 'q2' | 'q3' | 'q4'>('q1');
  const [showEventSchedule, setShowEventSchedule] = useState(false);
  const [itemSchedule, setItemSchedule] = useState<UnifiedScheduleConfig>(() =>
    createDefaultSchedule('event')
  );

  // 智慧提醒輸入
  const [remTitle, setRemTitle] = useState('');
  const [remTime, setRemTime] = useState('15:00');
  const [remRepeat, setRemRepeat] = useState<'none' | 'daily' | 'weekly'>('none');
  const [notifPerm, setNotifPerm] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  // 切換日期時自動載入該日筆記
  useEffect(() => {
    const entry = state.dailyNotes?.[selectedDate];
    setNoteTitle(entry?.title ?? `${selectedDate} 每日筆記`);
    setNoteContent(entry?.content ?? '');
    setNoteOriginal(entry?.originalText ?? '');
    setNoteTags(entry?.tags ? [...entry.tags] : ['#每日筆記']);
    setNoteMood(entry?.mood ?? '✨ 心流');
  }, [selectedDate, state.dailyNotes]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth0, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth0 + 1, 0).getDate();
    const cells: Array<{ dateKey: string; day: number } | null> = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ dateKey: formatDateKey(viewYear, viewMonth0, d), day: d });
    }
    return cells;
  }, [viewYear, viewMonth0]);

  const indicatorsByDate = useMemo(() => {
    const map: Record<string, { note: boolean; schedule: number; reminder: number; chronicle: boolean }> = {};
    const ensure = (k: string) => {
      if (!map[k]) map[k] = { note: false, schedule: 0, reminder: 0, chronicle: false };
      return map[k]!;
    };
    for (const [k, v] of Object.entries(state.dailyNotes ?? {})) {
      if (v.content.trim()) ensure(k).note = true;
    }
    for (const c of state.calendarItems ?? []) {
      ensure(c.dateKey).schedule += 1;
    }
    for (const r of state.reminders ?? []) {
      if (!r.done) ensure(r.dateKey).reminder += 1;
    }
    for (const ch of state.chronicles ?? []) {
      const m = ch.date.match(/\d{4}-\d{2}-\d{2}/);
      if (m) ensure(m[0]).chronicle = true;
    }
    return map;
  }, [state.dailyNotes, state.calendarItems, state.reminders, state.chronicles]);

  const dayScheduleItems = useMemo(
    () =>
      (state.calendarItems ?? [])
        .filter((i) => i.dateKey === selectedDate)
        .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99')),
    [state.calendarItems, selectedDate]
  );

  const dayReminders = useMemo(
    () =>
      (state.reminders ?? [])
        .filter((r) => r.dateKey === selectedDate || r.repeat === 'daily')
        .sort((a, b) => a.time.localeCompare(b.time)),
    [state.reminders, selectedDate]
  );

  const upcomingReminders = useMemo(
    () =>
      (state.reminders ?? [])
        .filter((r) => !r.done && r.dateKey !== selectedDate && r.repeat !== 'daily')
        .slice(0, 4),
    [state.reminders, selectedDate]
  );

  // 若【OM01-013 時序星曆儀】被拔掉，真實鎖定該系統功能並顯示專屬神具卡槽！
  if (!calendarUnlocked) {
    const calDef = getSystemModuleArtifactByKey('daily_calendar');
    const owned = calDef ? (state.collection[calDef.collectionId] ?? 0) > 0 : false;
    return (
      <div className="citadel-fade citadel-panel border-2 border-dashed border-[var(--gold-dark)] bg-gradient-to-b from-[#fffdf7] to-[#f4ead4] p-4 text-center space-y-3">
        <div className="text-[10px] citadel-sans font-bold tracking-[2px] text-[var(--accent-dark)]">
          ARTIFACT-POWERED MODULE · 神具卡槽未裝備
        </div>
        {calDef && (
          <LongPressZoomCard
            card={{
              code: calDef.id,
              name: calDef.name,
              subtitle: calDef.slotLabel,
              rarity: calDef.rarity,
              glyph: calDef.glyph,
              effectTitle: calDef.systemEffectTitle,
              effectDesc: calDef.systemEffectDesc,
              flavorText: calDef.flavorText,
              ownedLabel: owned ? '✓ 已擁有（目前拔除）' : `未解鎖（✦ ${calDef.unlockCostShards}）`,
            }}
            className="mx-auto max-w-[260px] rounded-2xl border-2 border-[var(--gold)] bg-[#fffef9] p-3 shadow-sm cursor-pointer"
          >
            <div className="text-3xl">{calDef.glyph}</div>
            <div className="text-sm font-bold text-[#2a241c] mt-1">{calDef.name}</div>
            <div className="text-[10px] citadel-sans text-[var(--gold-dark)] mt-0.5">
              {calDef.id} · {calDef.rarity}（長按放大看卡面）
            </div>
          </LongPressZoomCard>
        )}
        <p className="text-xs citadel-sans text-[var(--ink-muted)] leading-relaxed">
          「每日筆記 × 互動月曆 × 活動待辦」由系統神具 <strong>【OM01-013 時序星曆儀】</strong> 提供能力。
          <br />
          {owned
            ? '你已擁有此神具，目前處於「拔掉」狀態——重新插回神具槽即可立刻啟用！'
            : '完成新手第 5 話，或前往神具模組槽以星輝碎片兌換即可開啟！'}
        </p>
        <button
          type="button"
          onClick={onOpenModuleEquip}
          className="citadel-btn-primary !py-2 !text-xs"
        >
          {owned ? '📅 立即裝回【OM01-013 時序星曆儀】' : '⚔️ 前往神器模組插槽解鎖'}
        </button>
      </div>
    );
  }

  const stepMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth0 + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth0(d.getMonth());
  };

  const handleSaveCurrentDailyNote = () => {
    onSaveDailyNote({
      dateKey: selectedDate,
      title: noteTitle,
      content: noteContent,
      originalText: noteOriginal || undefined,
      tags: noteTags,
      mood: noteMood,
    });
  };

  const handleExtractBulletsToTodos = () => {
    const items = extractActionablesFromNote(noteContent);
    if (items.length === 0) {
      onShowToast('筆記內尚未偵測到明確列點或行動句，請先輸入或點「✨ 排版列點」！');
      return;
    }
    for (const act of items.slice(0, 4)) {
      onAddCalendarItem({
        dateKey: selectedDate,
        kind: 'todo',
        title: act,
        quadrant: 'q2',
      });
    }
    onShowToast(`☑️ 已從每日筆記自動萃取 ${Math.min(4, items.length)} 條待辦加入 ${selectedDate}！`);
  };

  const handleCreateReminderFromDaily = () => {
    if (!reminderUnlocked) {
      onShowToast('🔒 請先裝備【OM01-014 荷米斯鈴鐺】以開啟智慧提醒功能！');
      onOpenModuleEquip();
      return;
    }
    const cleanTitle = noteTitle.replace(/^\d{4}-\d{2}-\d{2}\s*/, '').trim() || '回顧今日每日筆記';
    onAddReminder({
      title: `📝 ${cleanTitle}`,
      dateKey: selectedDate,
      time: remTime || '21:00',
      repeat: 'none',
    });
  };

  const handleRequestBrowserNotify = async () => {
    if (typeof Notification === 'undefined') {
      onShowToast('此瀏覽器不支援系統推播，將改以站內金色鈴鐺提示通知！');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotifPerm(perm);
      onShowToast(
        perm === 'granted'
          ? '🔔 已開啟系統推播通知！提醒到點會同步發出桌面／手機通知。'
          : '已改為站內金色鈴鐺＋和弦音效提醒。'
      );
    } catch {
      onShowToast('提醒將以站內金色鈴鐺＋和弦音效呈現。');
    }
  };

  const reminderDef = getSystemModuleArtifactByKey('smart_reminder');

  return (
    <div className="citadel-fade space-y-3">
      {/* 1. 互動月曆總覽卡 */}
      <div className="citadel-panel space-y-2 border-[var(--gold)] bg-gradient-to-b from-[#fffef9] to-[#f7f0df]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              className="w-7 h-7 rounded-lg border border-[var(--border-line)] bg-white text-xs font-bold cursor-pointer hover:border-[var(--gold-dark)]"
              aria-label="上個月"
            >
              ‹
            </button>
            <span className="text-xs font-bold text-[#2a241c] tabular-nums px-1">
              📅 {viewYear} 年 {viewMonth0 + 1} 月
            </span>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              className="w-7 h-7 rounded-lg border border-[var(--border-line)] bg-white text-xs font-bold cursor-pointer hover:border-[var(--gold-dark)]"
              aria-label="下個月"
            >
              ›
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedDate(todayKey);
                setViewYear(Number(todayKey.slice(0, 4)));
                setViewMonth0(Number(todayKey.slice(5, 7)) - 1);
              }}
              className="px-2 py-0.5 rounded-md border border-[var(--accent)] bg-[#e6f7fa] text-[10px] citadel-sans font-bold text-[var(--accent-dark)] cursor-pointer"
            >
              回今天
            </button>
            <button
              type="button"
              onClick={onOpenModuleEquip}
              className="px-2 py-0.5 rounded-md border border-[var(--gold-dark)] bg-white text-[10px] citadel-sans font-bold text-[var(--gold-dark)] cursor-pointer"
              title="插拔系統神具模組卡（OM01-012..015）"
            >
              ⚔️ 神具
            </button>
          </div>
        </div>

        {/* 星期列 */}
        <div className="grid grid-cols-7 gap-1 text-center text-[9.5px] citadel-sans font-bold text-[var(--ink-muted)]">
          {WEEKDAY_LABELS.map((w) => (
            <div key={w}>{w}</div>
          ))}
        </div>

        {/* 日期網格（每格標記：綠=每日筆記 / 藍=活動待辦 / 紅=提醒 / 金=主堡日誌） */}
        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell, idx) => {
            if (!cell) return <div key={`empty-${idx}`} />;
            const isSelected = cell.dateKey === selectedDate;
            const isToday = cell.dateKey === todayKey;
            const ind = indicatorsByDate[cell.dateKey];
            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => setSelectedDate(cell.dateKey)}
                className={`rounded-lg py-1 px-0.5 flex flex-col items-center justify-center border transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#2a241c] text-[#f6ecd2] border-[#c9a14a] shadow-sm'
                    : isToday
                      ? 'bg-[#e6f7fa] text-[#005e70] border-[var(--accent)] font-bold'
                      : 'bg-white/85 text-[#2a241c] border-[var(--border-line)]/70 hover:border-[var(--gold)]'
                }`}
              >
                <span className="text-[11px] citadel-sans tabular-nums leading-none">{cell.day}</span>
                <span className="flex items-center gap-0.5 mt-1 h-1.5">
                  {ind?.note && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" title="有每日筆記" />}
                  {ind && ind.schedule > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-500" title={`${ind.schedule} 項活動/待辦`} />
                  )}
                  {ind && ind.reminder > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" title={`${ind.reminder} 個提醒`} />
                  )}
                  {ind?.chronicle && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" title="有記憶琥珀" />}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[9.5px] citadel-sans text-[var(--ink-muted)] pt-1 border-t border-[var(--border-line)]/60 flex-wrap gap-1">
          <span className="font-bold text-[var(--gold-dark)]">
            已選：{selectedDate} {selectedDate === todayKey ? '（今日）' : ''}
          </span>
          <span className="flex items-center gap-2">
            <span>🟢筆記</span>
            <span>🔵活動待辦</span>
            <span>🔴提醒</span>
            <span>🟡日誌</span>
          </span>
        </div>
      </div>

      {/* 2. 當日活動與待辦排程（一鍵推入 2×2 四象限開打！） */}
      <div className="citadel-panel space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[var(--gold-dark)]">
            📆 {selectedDate} 活動＆待辦排程（{dayScheduleItems.length}）
          </span>
          <span className="text-[9.5px] citadel-sans text-[var(--accent-dark)] font-bold">
            勾選 +25XP · 可推入四象限⚔️
          </span>
        </div>

        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setItemKind('event')}
            className={`px-2 py-1 rounded-lg text-[10.5px] citadel-sans font-bold border cursor-pointer ${
              itemKind === 'event'
                ? 'bg-sky-700 text-white border-sky-800'
                : 'bg-white text-[var(--ink-muted)] border-[var(--border-line)]'
            }`}
          >
            📅 活動
          </button>
          <button
            type="button"
            onClick={() => setItemKind('todo')}
            className={`px-2 py-1 rounded-lg text-[10.5px] citadel-sans font-bold border cursor-pointer ${
              itemKind === 'todo'
                ? 'bg-emerald-700 text-white border-emerald-800'
                : 'bg-white text-[var(--ink-muted)] border-[var(--border-line)]'
            }`}
          >
            ☑️ 待辦
          </button>
          <input
            type="time"
            value={itemTime}
            onChange={(e) => setItemTime(e.target.value)}
            aria-label="排程時間"
            className="citadel-input !w-24 !py-1 !text-[11px] tabular-nums"
          />
          <select
            value={itemQuadrant}
            onChange={(e) => setItemQuadrant(e.target.value as 'q1' | 'q2' | 'q3' | 'q4')}
            aria-label="對應四象限"
            className="citadel-input !w-20 !py-1 !text-[10.5px] font-bold"
          >
            <option value="q1">🔥Q1</option>
            <option value="q2">✦Q2</option>
            <option value="q3">⚡Q3</option>
            <option value="q4">🍃Q4</option>
          </select>
          <button
            type="button"
            onClick={() => setShowEventSchedule((v) => !v)}
            className={`px-2 py-1 rounded-lg border text-[10px] citadel-sans font-bold cursor-pointer shrink-0 ${
              showEventSchedule
                ? 'border-[var(--accent-dark)] bg-[#e6f7fa] text-[#005e70]'
                : 'border-[var(--border-line)] bg-white text-[var(--ink-muted)]'
            }`}
            title="設定循環次數／重複／觸發時間／有無提醒"
          >
            ⏱️ {showEventSchedule ? '收合規則' : '循環/提醒'}
          </button>
        </div>

        {showEventSchedule && (
          <ScheduleConfigEditor
            value={{ ...itemSchedule, triggerTime: itemSchedule.triggerTime || itemTime }}
            onChange={(next) => {
              setItemSchedule(next);
              if (next.triggerTime) setItemTime(next.triggerTime);
            }}
            compact
          />
        )}

        <div className="flex gap-1.5">
          <input
            type="text"
            value={itemTitle}
            onChange={(e) => setItemTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && itemTitle.trim()) {
                onAddCalendarItem({
                  dateKey: selectedDate,
                  kind: itemKind,
                  title: itemTitle,
                  time: itemTime,
                  quadrant: itemQuadrant,
                  schedule: showEventSchedule
                    ? { ...itemSchedule, triggerTime: itemSchedule.triggerTime || itemTime }
                    : undefined,
                });
                setItemTitle('');
              }
            }}
            disabled={isLayoutLocked}
            placeholder={itemKind === 'event' ? '輸入活動（如：產品對齊會議、健身課）…' : '輸入當日待辦事項…'}
            className="citadel-input flex-1 !py-1.5 !text-xs"
          />
          <button
            type="button"
            disabled={isLayoutLocked || !itemTitle.trim()}
            onClick={() => {
              onAddCalendarItem({
                dateKey: selectedDate,
                kind: itemKind,
                title: itemTitle,
                time: itemTime,
                quadrant: itemQuadrant,
                schedule: showEventSchedule
                  ? { ...itemSchedule, triggerTime: itemSchedule.triggerTime || itemTime }
                  : undefined,
              });
              setItemTitle('');
            }}
            className="citadel-btn-accent !px-3 !py-1.5 !text-xs shrink-0 disabled:opacity-40"
          >
            ＋ 加入
          </button>
        </div>

        {dayScheduleItems.length === 0 ? (
          <div className="text-[11px] citadel-sans text-[var(--ink-muted)] text-center py-2 bg-[#fffdf7] rounded-lg border border-dashed border-[var(--border-line)]">
            這天尚未排入活動或待辦，可手動新增或從下方每日筆記一鍵萃取！
          </div>
        ) : (
          <div className="space-y-1.5">
            {dayScheduleItems.map((it) => (
              <div
                key={it.id}
                className={`rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 ${
                  it.done
                    ? 'border-emerald-300 bg-emerald-50/60 opacity-75'
                    : 'border-[var(--border-line)] bg-[#fffef9]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onToggleCalendarItem(it.id)}
                    className={`w-5 h-5 rounded-md border flex items-center justify-center text-xs font-bold shrink-0 cursor-pointer ${
                      it.done
                        ? 'bg-emerald-600 border-emerald-700 text-white'
                        : 'bg-white border-[var(--gold-dark)] text-transparent'
                    }`}
                    aria-label={it.done ? '取消完成' : '標記完成'}
                  >
                    ✓
                  </button>
                  <div className="min-w-0">
                    <div className={`text-xs font-bold leading-snug break-words ${it.done ? 'line-through text-[var(--ink-muted)]' : 'text-[#2a241c]'}`}>
                      {it.kind === 'event' ? '📅 ' : '☑️ '}
                      {it.time ? <span className="text-[var(--accent-dark)] tabular-nums mr-1">{it.time}</span> : null}
                      {it.title}
                    </div>
                    {it.schedule && (
                      <div className="text-[9.5px] citadel-sans text-[var(--accent-dark)] leading-snug break-words">
                        {formatScheduleBadge(it.schedule)}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {!it.done && !it.linkedQuestId && (
                    <button
                      type="button"
                      onClick={() => onPromoteCalendarToQuest(it.id)}
                      className="px-2 py-0.5 rounded-md border border-[var(--gold-dark)] bg-[#fff7df] text-[10px] citadel-sans font-bold text-[#8f6b28] cursor-pointer"
                      title="推入 2×2 四象限戰術板進行遭遇戰與賺取獎勵"
                    >
                      ⚔️ 四象限
                    </button>
                  )}
                  {it.linkedQuestId && (
                    <span className="text-[9.5px] citadel-sans font-bold text-emerald-700 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-300">
                      已同步⚔️
                    </span>
                  )}
                  {!isLayoutLocked && <SafeDeleteButton onConfirm={() => onDeleteCalendarItem(it.id)} />}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. 智慧提醒鬧鐘（由神具 OM01-014 荷米斯鈴鐺 驅動；拔掉即鎖定！） */}
      {reminderUnlocked ? (
        <div className="citadel-panel space-y-2 border-rose-400/60 bg-gradient-to-r from-[#fffef9] to-rose-50/40">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-rose-900">
              🔔 智慧提醒鬧鐘（{dayReminders.length}）
            </span>
            <button
              type="button"
              onClick={() => void handleRequestBrowserNotify()}
              className="px-2 py-0.5 rounded-md border border-rose-400/60 bg-white text-[10px] citadel-sans font-bold text-rose-800 cursor-pointer"
            >
              {notifPerm === 'granted' ? '✓ 系統推播已開' : '🔔 開啟系統推播'}
            </button>
          </div>

          <div className="flex gap-1.5 flex-wrap">
            <input
              type="text"
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder="設定提醒事項（如：喝水、寄週報、晚間復盤）…"
              className="citadel-input flex-1 min-w-[140px] !py-1.5 !text-xs"
            />
            <input
              type="time"
              value={remTime}
              onChange={(e) => setRemTime(e.target.value)}
              aria-label="提醒時間"
              className="citadel-input !w-24 !py-1.5 !text-xs tabular-nums"
            />
            <select
              value={remRepeat}
              onChange={(e) => setRemRepeat(e.target.value as 'none' | 'daily' | 'weekly')}
              aria-label="提醒重複週期"
              className="citadel-input !w-20 !py-1.5 !text-[11px] font-bold"
            >
              <option value="none">單次</option>
              <option value="daily">每日</option>
              <option value="weekly">每週</option>
            </select>
            <button
              type="button"
              disabled={!remTitle.trim()}
              onClick={() => {
                onAddReminder({
                  title: remTitle,
                  dateKey: selectedDate,
                  time: remTime,
                  repeat: remRepeat,
                });
                setRemTitle('');
              }}
              className="px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs citadel-sans font-bold cursor-pointer disabled:opacity-40"
            >
              ＋ 設提醒
            </button>
          </div>

          {dayReminders.length > 0 && (
            <div className="space-y-1.5">
              {dayReminders.map((r) => (
                <div
                  key={r.id}
                  className={`rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 ${
                    r.done
                      ? 'border-emerald-300 bg-emerald-50/50 opacity-70'
                      : 'border-rose-300/80 bg-white'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className={`text-xs font-bold leading-snug break-words ${r.done ? 'line-through text-[var(--ink-muted)]' : 'text-rose-950'}`}>
                      🔔 <span className="tabular-nums text-rose-700 mr-1">{r.time}</span>
                      {r.title}
                    </div>
                    <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">
                      {r.dateKey} · {r.repeat === 'daily' ? '🔁 每日循環' : r.repeat === 'weekly' ? '🔁 每週循環' : '單次提醒'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {!r.done && (
                      <button
                        type="button"
                        onClick={() => onSnoozeReminder(r.id, 15)}
                        className="px-1.5 py-0.5 rounded border border-amber-500/60 bg-amber-50 text-[9.5px] citadel-sans font-bold text-amber-900 cursor-pointer"
                        title="延後 15 分鐘再提醒"
                      >
                        +15分
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleReminderDone(r.id)}
                      className="px-2 py-0.5 rounded bg-emerald-700 text-white text-[10px] citadel-sans font-bold cursor-pointer"
                    >
                      {r.done ? '已完成' : '✓ +15XP'}
                    </button>
                    <SafeDeleteButton onConfirm={() => onDeleteReminder(r.id)} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {upcomingReminders.length > 0 && (
            <div className="pt-1 border-t border-rose-200/70 text-[10px] citadel-sans text-[var(--ink-muted)] flex flex-wrap gap-1.5">
              <span className="font-bold text-rose-800">其他日期：</span>
              {upcomingReminders.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setSelectedDate(u.dateKey)}
                  className="px-1.5 py-0.5 rounded bg-white border border-rose-200 text-rose-900 cursor-pointer hover:border-rose-400"
                >
                  {u.dateKey.slice(5)} {u.time} {u.title.slice(0, 10)}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-rose-400/70 bg-rose-50/50 px-3 py-2 flex items-center justify-between gap-2 text-[11px] citadel-sans">
          <span className="text-rose-900">
            🔒 已拔除【{reminderDef?.id ?? 'OM01-014'} 荷米斯鈴鐺】· 智慧提醒鬧鐘已暫停
          </span>
          <button
            type="button"
            onClick={onOpenModuleEquip}
            className="px-2 py-1 rounded-lg bg-rose-700 text-white font-bold text-[10px] shrink-0 cursor-pointer"
          >
            🔔 裝回鈴鐺
          </button>
        </div>
      )}

      {/* 4. 當日每日筆記（筆記軟體級大空間撰寫畫布 ＋ 三合一互轉按鈕） */}
      <div className="citadel-panel space-y-2.5 border-[var(--accent)]">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <div className="text-xs font-bold text-[var(--gold-dark)]">
              📝 {selectedDate} 每日筆記（Daily Note）
            </div>
            <div className="text-[10px] citadel-sans text-[var(--ink-muted)]">
              {savedDaily?.updatedAt ? `上次儲存：${savedDaily.updatedAt}` : '首寫當日筆記即領 +25 XP · +1 WIS'}
            </div>
          </div>
          <div className="flex items-center gap-1 flex-wrap">
            {MOOD_CHIPS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setNoteMood(m)}
                className={`px-1.5 py-0.5 rounded-full text-[9.5px] citadel-sans font-bold border cursor-pointer ${
                  noteMood === m
                    ? 'bg-[#2a241c] text-[#ebd49a] border-[#2a241c]'
                    : 'bg-white text-[var(--ink-muted)] border-[var(--border-line)]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <OmniWritingStudio
          mode="daily"
          title={noteTitle}
          onTitleChange={setNoteTitle}
          content={noteContent}
          onContentChange={setNoteContent}
          originalText={noteOriginal}
          onOriginalTextChange={setNoteOriginal}
          onAutoSuggestedTags={(tags) => setNoteTags(Array.from(new Set([...noteTags, ...tags])))}
          aiArtifactEquipped={aiWriterUnlocked}
          onOpenModuleEquip={onOpenModuleEquip}
          disabled={isLayoutLocked}
          placeholder={`記錄 ${selectedDate} 的靈感、會議摘要、反思或直接貼上長段落文章（裝備 OM01-012 且開啟 AI 助寫時會自動排版列點＋抓標題＋保留原文）…`}
          saveLabel={`💾 儲存 ${selectedDate} 每日筆記`}
          onSave={handleSaveCurrentDailyNote}
          onShowToast={onShowToast}
        />

        {/* 三合一聯動操作列：儲存 / 萃取待辦 / 設提醒 / 升格萬能智庫 / 封存主堡日誌 */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleSaveCurrentDailyNote}
            className="citadel-btn-primary !py-2 !text-xs col-span-2"
          >
            💾 儲存 {selectedDate} 每日筆記（自動連結月曆）
          </button>
          <button
            type="button"
            disabled={!noteContent.trim()}
            onClick={handleExtractBulletsToTodos}
            className="citadel-btn-ghost !py-1.5 !text-[10.5px] font-bold disabled:opacity-40"
          >
            ☑️ 萃取列點 → 當日待辦
          </button>
          <button
            type="button"
            disabled={!noteContent.trim()}
            onClick={handleCreateReminderFromDaily}
            className="citadel-btn-ghost !py-1.5 !text-[10.5px] font-bold disabled:opacity-40"
          >
            🔔 標題設為當日提醒
          </button>
          <button
            type="button"
            disabled={!noteContent.trim()}
            onClick={() => {
              const lines = noteContent
                .split(/\n+/)
                .map((l) => l.replace(/^[#>*\-•\d.\s]+/, '').trim())
                .filter((l) => l.length >= 4);
              onPromoteDailyToOmniNote({
                title: noteTitle || `${selectedDate} 每日筆記`,
                summary: lines[0] || noteContent.slice(0, 120),
                snippets: lines.slice(0, 5).length > 0 ? lines.slice(0, 5) : [noteContent.slice(0, 140)],
                rawText: noteOriginal || noteContent,
                tags: noteTags,
                elementId: 'omni_memory',
              });
            }}
            className="citadel-btn-ghost !py-1.5 !text-[10.5px] font-bold disabled:opacity-40"
          >
            🧠 升格存入萬能智庫
          </button>
          <button
            type="button"
            disabled={!noteContent.trim()}
            onClick={() =>
              onPromoteDailyToChronicle({
                env: '☀️ 晴空巡航',
                highlight: noteTitle || `${selectedDate} 每日筆記`,
                lesson: noteContent.slice(0, 320),
                release: '',
              })
            }
            className="citadel-btn-ghost !py-1.5 !text-[10.5px] font-bold disabled:opacity-40"
          >
            ✒ 封存為記憶琥珀日誌
          </button>
        </div>
      </div>
    </div>
  );
}
