import { useMemo } from 'react';
import {
  buildWeeklyEvolutionReport,
  computeSpriteEvolution,
  getLast7DaysSeries,
  resolveWorldview,
  type RpgAppState,
} from '../rpgStore';

interface GrowthChartCardProps {
  readonly state: RpgAppState;
  readonly onCopyReport: (markdown: string) => void;
}

export function GrowthChartCard({ state, onCopyReport }: GrowthChartCardProps) {
  const wv = resolveWorldview(state);
  const series = useMemo(() => getLast7DaysSeries(state.dailyLog), [state.dailyLog]);
  const weekly = useMemo(() => buildWeeklyEvolutionReport(state), [state]);
  const spriteEvo = useMemo(() => computeSpriteEvolution(state.spriteXp), [state.spriteXp]);

  const maxXp = Math.max(50, ...series.map((d) => d.xp));

  return (
    <div className="citadel-panel space-y-2">
      {/* 萬能精靈進化階段條 */}
      <div className="space-y-1">
        <div className="flex justify-between items-center text-xs">
          <span className="font-bold text-[var(--gold-dark)]">
            {spriteEvo.stageGlyph} 精靈進化 · Lv.{spriteEvo.level} {spriteEvo.stageName}
          </span>
          <span className="text-[10.5px] citadel-sans text-[var(--accent-dark)] font-bold">
            {state.spriteXp} 共鳴
          </span>
        </div>
        <div className="citadel-xp-bg !h-1.5">
          <div className="citadel-xp-fill" style={{ width: `${spriteEvo.progressPct}%` }} />
        </div>
        <div className="flex justify-between text-[9.5px] citadel-sans text-[var(--ink-muted)]">
          <span>距離進化還需 {spriteEvo.xpRemain} 精靈共鳴</span>
          <span>下階：{spriteEvo.nextStageName}</span>
        </div>
      </div>

      {/* 近 7 日共鳴成長曲線 SVG */}
      <div className="pt-2 border-t border-[var(--border-line)]">
        <div className="flex justify-between items-center mb-1.5">
          <span className="text-[11px] font-bold text-[var(--ink)]">
            📈 近 7 日成長動能 (+{weekly.totalXp} {wv.vocab.xp})
          </span>
          <span
            className={`text-[10px] citadel-sans font-bold px-1.5 py-0.5 rounded-full ${
              weekly.growthDeltaPct >= 0
                ? 'bg-[rgba(0,168,198,0.12)] text-[var(--accent-dark)]'
                : 'bg-amber-500/15 text-amber-800'
            }`}
          >
            {weekly.growthDeltaPct >= 0 ? `↗ +${weekly.growthDeltaPct}%` : `↘ ${weekly.growthDeltaPct}%`}
          </span>
        </div>

        <svg
          viewBox="0 0 280 76"
          className="w-full h-[76px] overflow-visible"
          role="img"
          aria-label="近 7 日成長動能柱狀圖"
        >
          <defs>
            <linearGradient id="citadelBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" />
              <stop offset="100%" stopColor="var(--gold)" />
            </linearGradient>
          </defs>
          <line x1="6" y1="54" x2="274" y2="54" stroke="var(--border-line)" strokeWidth="1" />
          {series.map((day, idx) => {
            const x = 14 + idx * 38;
            const barHeight = day.xp > 0 ? Math.max(6, Math.round((day.xp / maxXp) * 44)) : 3;
            const y = 54 - barHeight;
            return (
              <g key={day.dateKey}>
                <title>
                  {day.shortLabel}: +{day.xp} {wv.vocab.xp} ({day.quests} 任務 / {day.habits} 習慣 / {day.pomodoros} 番茄)
                </title>
                <rect
                  x={x}
                  y={y}
                  width={20}
                  height={barHeight}
                  rx={4}
                  fill={day.xp > 0 ? 'url(#citadelBarGrad)' : 'rgba(143,107,40,0.18)'}
                />
                {day.xp > 0 && (
                  <text
                    x={x + 10}
                    y={y - 3}
                    textAnchor="middle"
                    fontSize="8"
                    fill="var(--gold-dark)"
                    fontFamily="Noto Sans TC, sans-serif"
                    fontWeight="700"
                  >
                    {day.xp}
                  </text>
                )}
                <text
                  x={x + 10}
                  y={68}
                  textAnchor="middle"
                  fontSize="8.5"
                  fill="var(--ink-muted)"
                  fontFamily="Noto Sans TC, sans-serif"
                >
                  {day.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--border-line)]">
          <span className="text-[10px] citadel-sans text-[var(--ink-muted)] truncate">
            {weekly.questsCompleted} 任務 · {weekly.habitCheckins} 習慣 · {weekly.pomodorosCompleted} 遠征
          </span>
          <button
            type="button"
            onClick={() => onCopyReport(weekly.markdown)}
            className="citadel-btn-ghost !text-[10.5px] shrink-0"
          >
            📋 複製進化週報
          </button>
        </div>
      </div>
    </div>
  );
}
