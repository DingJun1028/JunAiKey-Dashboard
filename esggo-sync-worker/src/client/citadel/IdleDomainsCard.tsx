import {
  getIdleDomainRates,
  getIdleDomainUpgradeCost,
  IDLE_DOMAIN_DEFS,
  type IdleDomainId,
} from '../heroStarChartEngine';
import type { RpgAppState } from '../rpgStore';

interface IdleDomainsCardProps {
  readonly state: RpgAppState;
  readonly onCollectBuffer: () => void;
  readonly onUpgradeDomain: (domainId: IdleDomainId) => void;
  readonly onSimulateOffline: () => void;
}

export function IdleDomainsCard({
  state,
  onCollectBuffer,
  onUpgradeDomain,
  onSimulateOffline,
}: IdleDomainsCardProps) {
  const idle = state.idleDomains;
  const rates = getIdleDomainRates(state);
  const pendingElem = Math.floor(idle.bufElementShards ?? 0);
  const pendingEnergy = Math.floor(idle.bufEnergy);
  const hasPending = pendingElem > 0 || pendingEnergy > 0;

  return (
    <section
      className="citadel-card space-y-2.5"
      aria-label="四大神域建設與被動放置引擎"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-[9.5px] tracking-[2px] citadel-sans font-bold text-[var(--accent-dark)]">
            IDLE DOMAINS · v9.0 神域建設與被動放置
          </div>
          <h3 className="text-sm font-bold text-[#2a241c]">
            🏛️ 四大神域建築（離線自動產出資源・主角 XP 靠真實功能成長）
          </h3>
        </div>
        <span className="px-2 py-0.5 rounded-full border border-amber-500 bg-amber-50 text-amber-900 text-[10.5px] citadel-sans font-bold tabular-nums shrink-0">
          ⚡ 產能 {Math.floor(idle.energy)}
        </span>
      </div>

      {/* 離線巡航結算提示橫幅 */}
      {idle.lastOfflineReport && (
        <div className="rounded-xl border border-amber-500 bg-gradient-to-r from-[#fffbeb] to-[#fef3c7] px-3 py-2 text-[11px] citadel-sans text-amber-950 flex items-center justify-between gap-2">
          <span>
            🌙 <strong>離線巡航 {idle.lastOfflineReport.elapsedSec} 秒結算：</strong>
            累積 +{idle.lastOfflineReport.elementShardsGained} ✨元素碎片 · +{idle.lastOfflineReport.energyGained} ⚡產能
            {idle.lastOfflineReport.starlightGained > 0 ? ` · +${idle.lastOfflineReport.starlightGained} ✦星輝` : ''}
            {idle.lastOfflineReport.soulGained > 0 ? ` · +${idle.lastOfflineReport.soulGained} ◈魂能` : ''}
          </span>
        </div>
      )}

      {/* 深黑金框：被動巡航即時速率＋一鍵領取暫存 */}
      <div className="rounded-xl border border-[var(--gold)] bg-gradient-to-br from-[#27222f] to-[#1a1621] text-[#f6f0e2] px-3 py-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-bold">⏱️ 被動巡航產出中（離線最長結算 8 小時）</div>
          <div className="text-[10.5px] citadel-sans text-[#ebd49a] tabular-nums mt-0.5">
            +{rates.elementShardRate.toFixed(2)} ✨元素碎片/秒 · +{rates.energyRate.toFixed(1)} ⚡產能/秒
          </div>
          <div className="text-[10px] citadel-sans text-slate-300 tabular-nums mt-0.5">
            待領暫存：{pendingElem} ✨元素碎片 · {pendingEnergy} ⚡產能（主角 XP 需靠使用程式獨有功能提升）
          </div>
        </div>
        <button
          type="button"
          disabled={!hasPending}
          onClick={onCollectBuffer}
          className="citadel-btn-primary !w-auto !py-1.5 !px-3 !text-[11px] shrink-0 disabled:opacity-45"
        >
          領取暫存
        </button>
      </div>

      {/* 四大神域建築 2×2 卡片網格 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {IDLE_DOMAIN_DEFS.map((def) => {
          const lv = idle.levels[def.id] ?? 0;
          const cost = getIdleDomainUpgradeCost(def, lv);
          const canBuy = idle.energy >= cost;
          const progPct =
            def.id === 'heliopolis'
              ? Math.min(100, idle.starProg)
              : def.id === 'takamagahara'
                ? Math.min(100, idle.soulProg)
                : null;
          const yieldLabel =
            def.id === 'olympus'
              ? `+${rates.elementShardRate.toFixed(2)} ✨/s`
              : def.id === 'valhalla'
                ? `+${rates.energyRate.toFixed(1)} ⚡/s`
                : def.id === 'heliopolis'
                  ? `✦ 星輝充能 ${rates.starRatePct.toFixed(1)}%/s`
                  : `◈ 魂能共振 ${rates.soulRatePct.toFixed(1)}%/s`;

          return (
            <div
              key={def.id}
              className="rounded-xl border border-[var(--border-line)] bg-[#fffdf8] p-2.5 flex flex-col justify-between gap-1.5"
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-[#2a241c] truncate">
                    {def.glyph} {def.name}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full bg-[var(--gold-light)] text-[#2a241c] text-[9.5px] citadel-sans font-bold shrink-0">
                    Lv.{lv}
                  </span>
                </div>
                <p className="text-[10px] citadel-sans text-[var(--ink-muted)] mt-1 leading-snug">
                  {def.desc}
                </p>
                {progPct !== null && (
                  <div className="w-full h-1.5 rounded-full bg-[var(--parchment-deep)] overflow-hidden mt-1.5">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${progPct}%`,
                        background: `linear-gradient(90deg, var(--gold-dark), ${def.accentHex})`,
                      }}
                    />
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-[var(--border-line)]/50">
                <span className="text-[10px] citadel-sans font-bold tabular-nums" style={{ color: def.accentHex }}>
                  {yieldLabel}
                </span>
                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => onUpgradeDomain(def.id)}
                  className="px-2 py-1 rounded-lg border border-[var(--gold-dark)] bg-gradient-to-b from-[#f3dfb0] to-[#c9a14a] text-[#2a241c] text-[10px] citadel-sans font-bold cursor-pointer disabled:opacity-45 shrink-0"
                >
                  升級 ⚡{cost}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* 底部快速工具列：模擬離線 10 分鐘測試 */}
      <div className="flex items-center justify-between gap-2 pt-1 text-[10px] citadel-sans text-[var(--ink-muted)]">
        <span>💡 完成現實特急件 (+40⚡)、番茄鐘 (+25⚡) 可直接升級神域！</span>
        <button
          type="button"
          onClick={onSimulateOffline}
          className="citadel-btn-ghost !py-1 !px-2 !text-[10px] shrink-0"
        >
          ⚡ 模擬離線 10 分鐘
        </button>
      </div>
    </section>
  );
}
