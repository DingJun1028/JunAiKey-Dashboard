import React, { useMemo, useState } from 'react';
import {
  analyzeCircadianPeak,
  broadcastRelayFocus,
  buildKarmaTimeline,
  buildRelicUrl,
  computeValenceWeather,
  createWeeklyRaidBoss,
  dealRaidDamage,
  parseVoiceToTcgBlueprint,
  scanStaleQuests,
  type WeeklyRaidBoss,
} from '../omniInnovations';
import type { RpgAppState } from '../rpgStore';

interface InnovationsPanelProps {
  readonly state: RpgAppState;
  readonly onCreateQuestFromVoice: (title: string, quadrant: 'Q1' | 'Q2' | 'Q3' | 'Q4', tag: string) => void;
  readonly onGrantAlchemyReward: (xp: number, stardust: number, message: string) => void;
  readonly onUpdateRaidBoss: (boss: WeeklyRaidBoss) => void;
  readonly onRecordDispatch: (entry: string) => void;
  readonly onShowToast: (msg: string) => void;
}

export function InnovationsPanel({
  state,
  onCreateQuestFromVoice,
  onGrantAlchemyReward,
  onUpdateRaidBoss,
  onRecordDispatch,
  onShowToast,
}: InnovationsPanelProps) {
  const [open, setOpen] = useState(false);
  const [voiceInput, setVoiceInput] = useState('');
  const [listening, setListening] = useState(false);
  const [dispatchInput, setDispatchInput] = useState('');
  const raidBoss = state.weeklyRaidBoss ?? createWeeklyRaidBoss();
  const dispatchLog = state.agentDispatches?.[0] ?? null;

  const totalQuests = state.quests.length || 1;
  const doneQuests = state.quests.filter((q) => q.status === 'done').length;
  const weather = useMemo(
    () => computeValenceWeather(state.valence ?? 0.2, doneQuests / totalQuests),
    [state.valence, doneQuests, totalQuests]
  );
  const circadian = useMemo(() => analyzeCircadianPeak(state.quests), [state.quests]);
  const staleQuests = useMemo(() => scanStaleQuests(state.quests), [state.quests]);
  const karmaNodes = useMemo(
    () => buildKarmaTimeline(state.chronicles, state.quests, 5),
    [state.chronicles, state.quests]
  );

  const handleVoiceForge = () => {
    const bp = parseVoiceToTcgBlueprint(voiceInput);
    onCreateQuestFromVoice(bp.title, bp.quadrant, bp.tag);
    setVoiceInput('');
    onShowToast(`🎙️ 已煉成 [${bp.quadrant}] 任務：${bp.title} (${bp.tag})`);
  };

  const handleStartMic = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => { lang: string; onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void; onend: () => void; start: () => void };
      webkitSpeechRecognition?: new () => { lang: string; onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void; onend: () => void; start: () => void };
    };
    const SR = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SR) {
      onShowToast('此瀏覽器不支援語音辨識，請直接輸入文字煉卡');
      return;
    }
    const rec = new SR();
    rec.lang = 'zh-TW';
    setListening(true);
    rec.onresult = (e) => {
      const text = e.results?.[0]?.[0]?.transcript ?? '';
      if (text) setVoiceInput(text);
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  const handleEntropyAlchemy = () => {
    const count = Math.max(1, staleQuests.length);
    const dust = count * 8;
    const xp = count * 12;
    onGrantAlchemyReward(xp, dust, `⚗️ 熵減煉金完成：處理 ${staleQuests.length} 件滯留任務，獲得 +${xp} XP 與 +${dust} 星屑`);
  };

  const handleRaidStrike = () => {
    const next = dealRaidDamage(raidBoss, Math.max(30, doneQuests * 15));
    onUpdateRaidBoss(next);
    if (next.defeated && !raidBoss.defeated) {
      onGrantAlchemyReward(120, 40, `⚔️ 擊敗週常 Boss【${next.name}】！獲得 +120 XP 與 +40 星屑`);
    } else {
      onShowToast(`⚔️ 對【${next.name}】造成真實傷害！剩餘 HP ${next.currentHp}/${next.maxHp}`);
    }
  };

  const handleDispatch = () => {
    const title = dispatchInput.trim() || '整理今日焦點研究';
    onRecordDispatch(`🤖 [OmniResearcher] 已完成「${title}」情報彙整：建議拆分為 3 個 15 分鐘行動步驟。`);
    setDispatchInput('');
    onGrantAlchemyReward(35, 10, `🛰️ 代理分身已回傳「${title}」戰利品報告 (+35 XP)`);
  };

  const handleCopyRelic = () => {
    const base = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : 'https://dingjun1028.github.io/JunAiKey-Dashboard/';
    const url = buildRelicUrl(base, 'lamp', 'athena-order');
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(url);
    }
    broadcastRelayFocus({
      active: true,
      goalTitle: 'NFC/QR 實體聖物喚醒',
      remainingSec: 1500,
      mode: 'pomodoro',
      updatedAt: Date.now(),
    });
    onShowToast('🏷️ 已複製實體聖物喚醒連結 (?relic=lamp) 並同步跨裝置接力狀態');
  };

  return (
    <div className="citadel-panel space-y-2 border-[var(--accent)]/60">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="min-w-0">
          <div className="text-[12.5px] font-bold text-[var(--ink)] flex items-center gap-1.5">
            <span>{weather.glyph}</span>
            <span className="truncate">萬能創新工坊 · {weather.label}</span>
          </div>
          <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)] truncate">
            {circadian.recommendation}
          </div>
        </div>
        <span className="text-xs font-bold text-[var(--accent-dark)] shrink-0">
          {open ? '收合 ▴' : '展開 ▾'}
        </span>
      </button>

      {open && (
        <div className="pt-2 border-t border-[var(--border-line)] space-y-2.5 text-[11px] citadel-sans">
          {/* 1. 熵減煉金 & 6. 週常 Boss */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="p-2 rounded-xl border border-[var(--border-line)] bg-[#fffdf8]">
              <div className="font-bold text-[var(--ink)]">⚗️ 熵減煉金術</div>
              <div className="text-[10px] text-[var(--ink-muted)] mt-0.5">
                偵測滯留／封緘任務：{staleQuests.length} 件
              </div>
              <button
                type="button"
                onClick={handleEntropyAlchemy}
                className="mt-1.5 w-full py-1.5 rounded-lg bg-[var(--gold)] text-[#2a241c] font-bold cursor-pointer"
              >
                煉化混沌碎片 (+XP/星屑)
              </button>
            </div>

            <div className="p-2 rounded-xl border border-[var(--border-line)] bg-[#fffdf8]">
              <div className="font-bold text-[var(--ink)] flex justify-between">
                <span>🐉 {raidBoss.name}</span>
                <span className="tabular-nums">{raidBoss.currentHp}/{raidBoss.maxHp}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-black/10 overflow-hidden mt-1">
                <div
                  className="h-full bg-gradient-to-r from-[#00a8c6] to-[#c9a14a] transition-all"
                  style={{ width: `${Math.round((raidBoss.currentHp / raidBoss.maxHp) * 100)}%` }}
                />
              </div>
              <button
                type="button"
                onClick={handleRaidStrike}
                className="mt-1.5 w-full py-1.5 rounded-lg bg-[#00829c] text-white font-bold cursor-pointer"
              >
                {raidBoss.defeated ? '✦ 已擊敗！再戰一輪' : `⚔️ 共鳴攻擊 (已擊 ${raidBoss.allyHits} 次)`}
              </button>
            </div>
          </div>

          {/* 4. 語音速記煉卡 */}
          <div className="p-2 rounded-xl border border-[var(--border-line)] bg-[#fffdf8] space-y-1.5">
            <div className="font-bold text-[var(--ink)]">🎙️ 時空回音・語音速記煉卡</div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={handleStartMic}
                className={`px-2.5 py-1.5 rounded-lg font-bold shrink-0 cursor-pointer ${
                  listening ? 'bg-rose-600 text-white' : 'bg-[#2a241c] text-[#ebd49a]'
                }`}
              >
                {listening ? '錄音中…' : '🎤 語音'}
              </button>
              <input
                type="text"
                value={voiceInput}
                onChange={(e) => setVoiceInput(e.target.value)}
                placeholder="輸入或口述靈感（例：今天完成核心架構 #OmniCore）"
                className="flex-1 min-w-0 px-2 py-1 rounded-lg border border-[var(--border-line)] bg-white text-[var(--ink)]"
              />
              <button
                type="button"
                onClick={handleVoiceForge}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--accent)] text-white font-bold shrink-0 cursor-pointer"
              >
                煉卡
              </button>
            </div>
          </div>

          {/* 7. JunAiKey 代理分身派遣 */}
          <div className="p-2 rounded-xl border border-[var(--border-line)] bg-[#fffdf8] space-y-1.5">
            <div className="font-bold text-[var(--ink)]">🛰️ JunAiKey 代理分身派遣</div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={dispatchInput}
                onChange={(e) => setDispatchInput(e.target.value)}
                placeholder="指派任務給 OmniAgent 分身..."
                className="flex-1 min-w-0 px-2 py-1 rounded-lg border border-[var(--border-line)] bg-white text-[var(--ink)]"
              />
              <button
                type="button"
                onClick={handleDispatch}
                className="px-2.5 py-1.5 rounded-lg bg-[#2a241c] text-[#ebd49a] font-bold shrink-0 cursor-pointer"
              >
                派遣
              </button>
            </div>
            {dispatchLog && <div className="text-[10px] text-[var(--accent-dark)]">{dispatchLog}</div>}
          </div>

          {/* 5. 因果律時間軸 & 9. 實體聖物連結 */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="text-[10px] text-[var(--ink-muted)] truncate">
              ⏳ 因果軸最近 {karmaNodes.length} 筆：{karmaNodes[0]?.title ?? '尚無完成紀錄'}
            </div>
            <button
              type="button"
              onClick={handleCopyRelic}
              className="px-2.5 py-1 rounded-lg border border-[var(--gold-dark)] bg-[#fffdf7] text-[var(--ink)] font-bold cursor-pointer"
            >
              🏷️ 複製 NFC/QR 聖物連結
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
