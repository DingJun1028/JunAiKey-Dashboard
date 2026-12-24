import type {
  ScheduleMode,
  ScheduleRepeatRule,
  UnifiedScheduleConfig,
} from '../scheduleSpec';
import { formatScheduleBadge } from '../scheduleSpec';

interface ScheduleConfigEditorProps {
  readonly value: UnifiedScheduleConfig;
  readonly onChange: (next: UnifiedScheduleConfig) => void;
  readonly compact?: boolean;
}

export function ScheduleConfigEditor({
  value,
  onChange,
  compact = false,
}: ScheduleConfigEditorProps) {
  const setMode = (mode: ScheduleMode) => {
    onChange({
      ...value,
      mode,
      repeatRule:
        mode === 'once'
          ? 'none'
          : value.repeatRule === 'none'
            ? 'daily'
            : value.repeatRule,
      totalCycles: mode === 'cycles' ? Math.max(2, value.totalCycles ?? 7) : value.totalCycles,
    });
  };

  return (
    <div
      className={`rounded-xl border border-[var(--border-line)] bg-[#faf5e8]/90 ${
        compact ? 'p-2 space-y-1.5' : 'p-2.5 space-y-2'
      }`}
    >
      <div className="flex items-center justify-between gap-1.5 flex-wrap">
        <span className="text-[10px] citadel-sans font-bold text-[var(--gold-dark)]">
          ⏱️ 排程規則（單次／重複／循環次數・觸發時間・提醒）
        </span>
        <span className="text-[9.5px] citadel-sans font-bold text-[var(--accent-dark)]">
          {formatScheduleBadge(value)}
        </span>
      </div>

      {/* 模式切換：單次 / 重複 / 循環次數 */}
      <div className="grid grid-cols-3 gap-1">
        {(
          [
            { id: 'once', label: '⚡ 單次' },
            { id: 'repeat', label: '🔁 重複' },
            { id: 'cycles', label: '🔄 循環次數' },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={`py-1 px-1.5 rounded-lg border text-[10.5px] citadel-sans font-bold cursor-pointer transition ${
              value.mode === m.id
                ? 'border-[var(--accent-dark)] bg-[#e6f7fa] text-[#005e70]'
                : 'border-[var(--border-line)] bg-white text-[var(--ink-muted)]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* 重複頻率 & 循環次數 */}
      {value.mode !== 'once' && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <select
            value={value.repeatRule === 'none' ? 'daily' : value.repeatRule}
            onChange={(e) =>
              onChange({ ...value, repeatRule: e.target.value as ScheduleRepeatRule })
            }
            aria-label="選擇重複頻率"
            className="citadel-select !py-1 !text-[11px] flex-1 min-w-[96px]"
          >
            <option value="daily">每日重複</option>
            <option value="weekdays">僅平日（一～五）</option>
            <option value="weekly">每週重複</option>
            <option value="monthly">每月重複</option>
          </select>

          {value.mode === 'cycles' && (
            <label className="flex items-center gap-1 text-[11px] citadel-sans font-bold text-[var(--ink)] bg-white rounded-lg border border-[var(--border-line)] px-2 py-1">
              <span>共</span>
              <input
                type="number"
                min={1}
                max={365}
                value={value.totalCycles ?? 7}
                onChange={(e) =>
                  onChange({
                    ...value,
                    totalCycles: Math.max(1, Math.min(365, Number(e.target.value) || 1)),
                  })
                }
                aria-label="循環次數"
                className="w-12 text-center bg-transparent outline-none font-bold text-[var(--accent-dark)]"
              />
              <span>次</span>
            </label>
          )}
        </div>
      )}

      {/* 觸發時間 ＋ 有無提醒開關 */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <label className="flex items-center gap-1 text-[10.5px] citadel-sans font-bold text-[var(--ink-muted)] bg-white rounded-lg border border-[var(--border-line)] px-2 py-1 flex-1 min-w-[130px]">
          <span>⏰ 觸發</span>
          <input
            type="time"
            value={value.triggerTime ?? ''}
            onChange={(e) => onChange({ ...value, triggerTime: e.target.value })}
            aria-label="設定觸發時間"
            className="bg-transparent outline-none text-[var(--ink)] font-bold text-[11px] flex-1"
          />
        </label>

        <button
          type="button"
          onClick={() => onChange({ ...value, reminderEnabled: !value.reminderEnabled })}
          className={`px-2.5 py-1.5 rounded-lg border text-[10.5px] citadel-sans font-bold cursor-pointer transition shrink-0 ${
            value.reminderEnabled
              ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
              : 'border-[var(--border-line)] bg-white text-[var(--ink-muted)]'
          }`}
          aria-pressed={value.reminderEnabled}
        >
          {value.reminderEnabled ? '🔔 開啟提醒' : '🔕 無提醒'}
        </button>
      </div>
    </div>
  );
}
