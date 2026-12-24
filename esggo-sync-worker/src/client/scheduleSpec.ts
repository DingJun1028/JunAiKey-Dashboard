/**
 * 統一排程與循環規則引擎（Unified Schedule & Recurrence Spec）
 * 適用於：習慣 (Habit) / 任務 (Quest) / 活動 (Event) / 里程碑 (Milestone)
 * 支援：循環模式（單次 / 重複 / 循環次數）、重複頻率、觸發時間、有無提醒
 */

export type ScheduleMode = 'once' | 'repeat' | 'cycles';
export type ScheduleRepeatRule = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';

export interface UnifiedScheduleConfig {
  /** 執行模式：once 單次｜repeat 重複｜cycles 指定循環次數 */
  readonly mode: ScheduleMode;
  /** 重複週期（mode === 'repeat' 或 'cycles' 時生效） */
  readonly repeatRule: ScheduleRepeatRule;
  /** 指定循環總次數（mode === 'cycles' 時生效，例如 5 次、21 次） */
  readonly totalCycles?: number;
  /** 已完成循環次數 */
  readonly completedCycles?: number;
  /** 觸發時間（HH:MM，如 "08:30"） */
  readonly triggerTime?: string;
  /** 觸發／開始日期（YYYY-MM-DD） */
  readonly triggerDate?: string;
  /** 是否啟用提醒通知（開啟時會自動聯動智慧提醒鬧鐘） */
  readonly reminderEnabled: boolean;
}

export const DEFAULT_SCHEDULE_CONFIG: UnifiedScheduleConfig = {
  mode: 'once',
  repeatRule: 'none',
  totalCycles: 7,
  completedCycles: 0,
  triggerTime: '',
  reminderEnabled: false,
};

export function createDefaultSchedule(
  preset: 'habit' | 'quest' | 'event' | 'milestone' = 'quest'
): UnifiedScheduleConfig {
  if (preset === 'habit') {
    return {
      mode: 'repeat',
      repeatRule: 'daily',
      totalCycles: 21,
      completedCycles: 0,
      triggerTime: '08:00',
      reminderEnabled: true,
    };
  }
  if (preset === 'milestone') {
    return {
      mode: 'cycles',
      repeatRule: 'weekly',
      totalCycles: 10,
      completedCycles: 0,
      triggerTime: '20:00',
      reminderEnabled: true,
    };
  }
  if (preset === 'event') {
    return {
      mode: 'once',
      repeatRule: 'none',
      totalCycles: 3,
      completedCycles: 0,
      triggerTime: '14:00',
      reminderEnabled: true,
    };
  }
  return {
    mode: 'once',
    repeatRule: 'none',
    totalCycles: 3,
    completedCycles: 0,
    triggerTime: '',
    reminderEnabled: false,
  };
}

export const REPEAT_RULE_LABEL: Readonly<Record<ScheduleRepeatRule, string>> = {
  none: '單次',
  daily: '每日',
  weekdays: '平日',
  weekly: '每週',
  monthly: '每月',
};

export function formatScheduleBadge(cfg?: UnifiedScheduleConfig | null): string {
  if (!cfg) return '';
  const parts: string[] = [];
  if (cfg.mode === 'cycles') {
    const done = cfg.completedCycles ?? 0;
    const total = Math.max(1, cfg.totalCycles ?? 1);
    const rep = cfg.repeatRule !== 'none' ? `${REPEAT_RULE_LABEL[cfg.repeatRule]}·` : '';
    parts.push(`🔄 ${rep}${done}/${total}次`);
  } else if (cfg.mode === 'repeat') {
    parts.push(`🔁 ${REPEAT_RULE_LABEL[cfg.repeatRule === 'none' ? 'daily' : cfg.repeatRule]}`);
  } else {
    parts.push('⚡ 單次');
  }
  if (cfg.triggerTime) {
    parts.push(`⏰${cfg.triggerTime}`);
  }
  parts.push(cfg.reminderEnabled ? '🔔提醒' : '🔕無提醒');
  return parts.join(' · ');
}

export function advanceScheduleCycle(cfg?: UnifiedScheduleConfig): {
  next?: UnifiedScheduleConfig;
  allCyclesFinished: boolean;
} {
  if (!cfg) return { next: undefined, allCyclesFinished: true };
  if (cfg.mode === 'repeat') {
    return {
      next: { ...cfg, completedCycles: (cfg.completedCycles ?? 0) + 1 },
      allCyclesFinished: false,
    };
  }
  if (cfg.mode === 'cycles') {
    const total = Math.max(1, cfg.totalCycles ?? 1);
    const nextDone = Math.min(total, (cfg.completedCycles ?? 0) + 1);
    return {
      next: { ...cfg, completedCycles: nextDone },
      allCyclesFinished: nextDone >= total,
    };
  }
  return { next: cfg, allCyclesFinished: true };
}

export function mapScheduleToReminderRepeat(
  cfg?: UnifiedScheduleConfig
): 'none' | 'daily' | 'weekly' {
  if (!cfg || cfg.mode === 'once') return 'none';
  if (cfg.repeatRule === 'weekly' || cfg.repeatRule === 'monthly') return 'weekly';
  return 'daily';
}
