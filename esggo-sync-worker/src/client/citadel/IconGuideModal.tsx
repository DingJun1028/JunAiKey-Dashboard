import { useEffect, useMemo, useRef, useState } from 'react';
import { tc, type CitadelLocale } from '../citadelI18n';
import { HERO_FACTIONS, HERO_STAT_META } from '../heroStarChartCatalog';
import {
  OMNI_ICON_GROUPS,
  OMNI_ICON_REGISTRY,
  OmniSvgIcon,
  type OmniIconGroup,
  type OmniIconName,
} from './OmniIcons';

const RECENT_ICONS_KEY = 'omnikey_icon_guide_recent_v1';
const ONBOARDING_PROGRESS_KEY = 'omnikey_onboarding_checklist_v1';

export type HelpCenterTab = 'icons' | 'manual' | 'whitepaper';

interface OnboardingStepDef {
  readonly id: string;
  readonly stepNo: string;
  readonly icon: OmniIconName;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly summaryZh: string;
  readonly summaryEn: string;
  readonly tipZh: string;
  readonly tipEn: string;
}

const ONBOARDING_STEPS: readonly OnboardingStepDef[] = [
  {
    id: 'step-1-checkin',
    stepNo: '01',
    icon: 'icon-tcg-draw',
    titleZh: '晨間燈塔校準＆抽取今日戰場環境與手牌',
    titleEn: 'Daily Beacon Check-in & Draw Daily Battlefield',
    summaryZh:
      '進入【主堡中樞】完成每日燈塔校準，抽取今日 1 張【戰場環境卡】與 3 張【策略手牌】，同時領取 🍀 LUK 幸運素質與雙能量補給。',
    summaryEn:
      'Perform Daily Beacon Check-in in Hub, draw 1 Battlefield Environment card and 3 Strategy Hand cards, and earn LUK + dual energy.',
    tipZh: '💡 若抽到高壓環境卡，可依環境增益調整今日主力任務類型（如深度專注 20 分鐘或攻堅 1.5× XP）。',
    tipEn: '💡 Adapt today’s priorities to the environment card buff (e.g. 20m focus or 1.5x assault XP).',
  },
  {
    id: 'step-2-quest-seal',
    stepNo: '02',
    icon: 'icon-nav-quests',
    titleZh: '建立現實任務・自動抓取「任務星盤印記」',
    titleEn: 'Create a Real Quest with Auto Star Seal',
    summaryZh:
      '切換至【特急件（3×5 戰術矩陣）】，輸入任務標題與描述。系統會自動判讀文字並標記五大素質印記（⚔️ STR / 🛡️ VIT / 🧠 INT / 🔮 WIS / 🍀 LUK），決定完成後的素質成長與星盤解鎖門檻。',
    summaryEn:
      'Open Quests (3×5 Matrix) and enter a task. The system auto-detects its Star Seal (STR/VIT/INT/WIS/LUK) from your description.',
    tipZh: '💡 前排 5 格為今日核心佇列，中排為支援待辦，後排為軌道滯空區；可隨時單鍵位移防過載。',
    tipEn: '💡 Frontline (5 slots) = active queue; Backline = support; Slipstream = next week.',
  },
  {
    id: 'step-3-encounter',
    stepNo: '03',
    icon: 'icon-tcg-engage',
    titleZh: '發起「雙向出牌遭遇對決」降維破局',
    titleEn: 'Engage in Dynamic Card Duel',
    summaryZh:
      '點擊任一任務的「出牌遭遇對決」圖示：系統會先打出 1～3 張敵方阻礙牌（如完美主義封緘、巨獸資訊過載），你可消耗 💎 元素水晶打出策略手牌，或消耗 🔷 精靈法力施放荷米斯／盟軍主動技破局！',
    summaryEn:
      'Engage any quest to counter enemy obstacle cards using 💎 Crystals (strategy hand) and 🔷 Mana (Hero Star Chart active skills).',
    tipZh: '💡 遭遇戰頂部會顯示「✨ 萬能精靈破局建議」，照著推薦出牌可一擊達成完美破局 (+20% XP)！',
    tipEn: '💡 Follow the live OmniGennie Counter Hint at the top of the encounter for a +20% Perfect Clear!',
  },
  {
    id: 'step-4-real-xp',
    stepNo: '04',
    icon: 'icon-focus-play',
    titleZh: '使用程式獨有功能累積真實主角 XP',
    titleEn: 'Earn Real Hero XP via Core App Features',
    summaryZh:
      '啟動【番茄遠征】、撰寫【萬能筆記 OmniNote】、封存【主堡日誌】、兌現【奉獻契約】或【習慣打卡】。本系統嚴格執行「主角 XP 只能靠真實使用獨有功能成長」，放置掛機絕不送免費主角經驗。',
    summaryEn:
      'Run Pomodoro, compile OmniNotes, log Chronicles, or complete Oaths/Habits. Hero XP strictly requires real feature usage (never AFK).',
    tipZh: '💡 撰寫 OmniNote 會自動抓取標題、濃縮知識片段並配對 #OmniTag，同時提升 🧠 INT 智力！',
    tipEn: '💡 OmniNote auto-extracts titles, snippets, and #OmniTag while boosting INT.',
  },
  {
    id: 'step-5-starchart',
    stepNo: '05',
    icon: 'icon-star-chart',
    titleZh: '開啟「英雄星盤殿堂」・主神供養＆血誓同盟',
    titleEn: 'Open Hero Star Chart · Offering & Blood Oath',
    summaryZh:
      '點擊頂部星盤圖示，將 ✨ 萬能元素碎片交給萬能精靈供養【HERO-01 荷米斯】開啟更深層星盤，並以 🌠 星盤碎片點亮 60 技能三系節點；再與雅典娜／機甲索爾／量子拉／天照大御神締結血誓、高舉盟軍陣營旗，讓雙星盤同時疊加！',
    summaryEn:
      'Offer Element Shards to unlock deeper Star Chart tiers, light up Hermes’ 60 nodes, and raise an Ally Banner for dual-Star-Chart synergy.',
    tipZh: '💡 每個星盤節點依系別需要對應的 STR/VIT/INT/WIS/LUK 主角素質達標才能點亮。',
    tipEn: '💡 Deeper Star Chart nodes require matching STR/VIT/INT/WIS/LUK stat milestones.',
  },
  {
    id: 'step-6-idle-domains',
    stepNo: '06',
    icon: 'icon-idle-domains',
    titleZh: '經營「四大神域被動建設」與離線巡航',
    titleEn: 'Build 4 Idle Domains & Offline Cruise',
    summaryZh:
      '在主堡中樞升級奧林匹斯燈塔（✨ 元素碎片）、瓦爾哈拉反應爐（⚡ 神域產能）、星辰古國方尖碑（✦ 星輝）與高天原千本鳥居（◈ 魂能）。離線期間最多累積 8 小時收益，回城一鍵收割！',
    summaryEn:
      'Upgrade Olympus Beacon, Valhalla Reactor, Heliopolis Obelisk, and Takamagahara Torii to passively generate Shards, Energy, Starlight & Soul.',
    tipZh: '💡 高舉【機甲索爾】旗幟使反應爐產能 +25%，高舉【量子拉】旗幟使方尖碑星輝 +25%！',
    tipEn: '💡 Raise Thor Banner for +25% Reactor energy; Ra Banner for +25% Obelisk Starlight!',
  },
  {
    id: 'step-7-runes-ai',
    stepNo: '07',
    icon: 'icon-ai-strategy',
    titleZh: '插入異界符文＆啟動萬能精靈 360° AI 雷達',
    titleEn: 'Socket Otherworld Runes & OmniGennie AI Radar',
    summaryZh:
      '前往【聖典寶庫 → 異界符文】插入 Gmail / Calendar / Notion / GitHub 等 APP 符文開啟完全集成；並在右側指揮儀點擊【最佳策略 / 下一步 / 戰況結算 / 卡牌解析】4 枚 AI 圖示鍵取得全盤戰術指導！',
    summaryEn:
      'Socket Gmail/Notion/GitHub Runes for app integration, and use the 4 OmniGennie AI Radar icon buttons for Strategy, Next Steps, Settlement & Card Analysis.',
    tipZh: '💡 長按全站任一 SVG 圖示約 0.5 秒，即可瞬間跳轉本說明中心並高亮該圖示的作用！',
    tipEn: '💡 Long-press any SVG icon (~0.5s) anywhere in the app to jump directly to its entry here!',
  },
];

const SIX_SECRET_ARTS: readonly {
  readonly order: string;
  readonly name: string;
  readonly cost: number;
  readonly effect: string;
}[] = [
  { order: '一式', name: '真見 True Sight', cost: 5, effect: '看對手手牌、封緘最高費 1 張（費用 +2）、抽 1' },
  { order: '二式', name: '善緣 Benevolent Bond', cost: 6, effect: '主堡回 6、友方各回 2、忠誠 +1' },
  { order: '三式', name: '美詠 Hymn of Beauty', cost: 6, effect: '全體速攻且攻擊 +2（本回合）' },
  { order: '四式', name: '信約 Covenant of Trust', cost: 7, effect: '棄牌區取回 2 張、忠誠 +2' },
  { order: '五式', name: '通達 Mastery of Connection', cost: 7, effect: '抽 3、本回合運算點 +2' },
  { order: '六式', name: '終始歸一 Unity of Beginning and End', cost: 8, effect: '忠誠 -5、消滅對手全單位、對手主堡 -5' },
];

const SIX_SEAL_SHAPES: readonly {
  readonly shape: string;
  readonly meaning: string;
  readonly factions: string;
}[] = [
  { shape: '拱形 arch（上圓下方）', meaning: '門、神龕、信件封口', factions: '光輝、冥界、聖火、星辰古國、黃泉暗影眾' },
  { shape: '菱形 diamond（旋轉 45°）', meaning: '矛尖、鑰匙齒、雷擊點', factions: '戰火、雷霆、雷鳴、太陽船、JunAiKey、萬能代理' },
  { shape: '圓形 circle（50%）', meaning: '日輪、星體、漩渦、共振', factions: '日光、海域、天空、星辰、日輪、創世中樞、全同調' },
  { shape: '盾形 shield（盾徽）', meaning: '守護、裁決、榮譽', factions: '冥界審判、英靈殿、瓦爾哈拉、鐵壁、主堡、奧林帕斯' },
  { shape: '六角形 hex（六邊形）', meaning: '病毒衣殼、傳送門、蜂巢結構', factions: '跨界、跨界聯合、天穹、深淵病毒、創世病毒、暗網' },
  { shape: '方形 square（直角方框）', meaning: '規矩、書冊、邊界、格柵', factions: '秩序、聖域、真理書記、高天原、高天原幕府、中立' },
];

function loadRecentIcons(): OmniIconName[] {
  try {
    const raw = localStorage.getItem(RECENT_ICONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed.slice(0, 6) as OmniIconName[]) : [];
  } catch {
    return [];
  }
}

function recordRecentIcon(id: OmniIconName): OmniIconName[] {
  const prev = loadRecentIcons().filter((x) => x !== id);
  const next = [id, ...prev].slice(0, 6);
  try {
    localStorage.setItem(RECENT_ICONS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

function loadOnboardingDone(): string[] {
  try {
    const raw = localStorage.getItem(ONBOARDING_PROGRESS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveOnboardingDone(ids: string[]): void {
  try {
    localStorage.setItem(ONBOARDING_PROGRESS_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage quota errors
  }
}

interface IconGuideModalProps {
  readonly open: boolean;
  readonly locale: CitadelLocale;
  readonly highlightIconId: OmniIconName | null;
  readonly initialTab?: HelpCenterTab;
  readonly onClose: () => void;
}

export function IconGuideModal({
  open,
  locale,
  highlightIconId,
  initialTab = 'icons',
  onClose,
}: IconGuideModalProps) {
  const [activeTab, setActiveTab] = useState<HelpCenterTab>(initialTab);
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<OmniIconGroup | 'all'>('all');
  const [recentIds, setRecentIds] = useState<OmniIconName[]>(() => loadRecentIcons());
  const [activeHighlight, setActiveHighlight] = useState<OmniIconName | null>(highlightIconId);
  const [doneSteps, setDoneSteps] = useState<string[]>(() => loadOnboardingDone());
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setGroupFilter('all');
    if (highlightIconId) {
      setActiveTab('icons');
      setActiveHighlight(highlightIconId);
      setRecentIds(recordRecentIcon(highlightIconId));
      window.setTimeout(() => {
        const el = document.getElementById(`guide-item-${highlightIconId}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    } else {
      setActiveTab(initialTab);
      setActiveHighlight(null);
      if (initialTab === 'icons') {
        window.setTimeout(() => searchRef.current?.focus(), 30);
      }
    }
  }, [open, highlightIconId, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return OMNI_ICON_REGISTRY.filter((item) => {
      if (groupFilter !== 'all' && item.group !== groupFilter) return false;
      if (!q) return true;
      const haystack = `${item.id} ${item.labelZh} ${item.labelEn} ${item.descZh} ${item.descEn} ${item.aliases}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [query, groupFilter]);

  if (!open) return null;

  const focusItem = (id: OmniIconName) => {
    setActiveTab('icons');
    setGroupFilter('all');
    setQuery('');
    setActiveHighlight(id);
    setRecentIds(recordRecentIcon(id));
    window.setTimeout(() => {
      document.getElementById(`guide-item-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 30);
  };

  const toggleOnboardingStep = (stepId: string) => {
    setDoneSteps((prev) => {
      const next = prev.includes(stepId) ? prev.filter((x) => x !== stepId) : [...prev, stepId];
      saveOnboardingDone(next);
      return next;
    });
  };

  const onboardingPct = Math.round((doneSteps.length / ONBOARDING_STEPS.length) * 100);

  return (
    <div
      className="fixed inset-0 z-[130] bg-black/70 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-3 citadel-fade"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={tc('iconGuideTitle', locale)}
    >
      <div
        className="w-full max-w-[660px] max-h-[88svh] flex flex-col rounded-2xl border-2 border-[var(--gold-dark)] bg-[#f6f0e2] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 頂部標題與三頁籤總覽 */}
        <div className="px-4 py-3 border-b border-[var(--border-line)] bg-[#fffdf7] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] tracking-[2px] citadel-sans uppercase text-[var(--gold-dark)] font-bold">
                OMNI-CITADEL HELP CENTER · {OMNI_ICON_REGISTRY.length} SVG ICONS · MANUAL &amp; WHITEPAPER
              </div>
              <h2 className="text-base font-bold text-[#2a241c]">
                {locale === 'en'
                  ? 'Help Center · Adventure Manual & Whitepaper'
                  : '說明中心・完全冒險手冊與攻略白皮書'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={tc('cmdClose', locale)}
              className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--border-line)] bg-[#f6f0e2] text-xs citadel-sans font-bold text-[#2a241c] hover:bg-[#ebd49a]/40 transition cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* 三頁籤切換列 */}
          <div className="grid grid-cols-3 gap-1.5" role="tablist" aria-label="Help Center Sections">
            {(
              [
                ['icons', locale === 'en' ? `🎨 Icon Guide (${OMNI_ICON_REGISTRY.length})` : `🎨 Icon 說明中心 (${OMNI_ICON_REGISTRY.length})`],
                ['manual', locale === 'en' ? `🗺️ Manual (${doneSteps.length}/7)` : `🗺️ 完全冒險手冊 (${doneSteps.length}/7)`],
                ['whitepaper', locale === 'en' ? '📖 Game Whitepaper' : '📖 攻略白皮書設定集'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={activeTab === key}
                onClick={() => setActiveTab(key)}
                className={`py-2 px-2 rounded-xl text-[11px] citadel-sans font-bold transition cursor-pointer border ${
                  activeTab === key
                    ? 'bg-[#2a241c] text-[#ebd49a] border-[var(--gold-dark)] shadow-sm'
                    : 'bg-[#f6f0e2] text-[#6e604b] border-[var(--border-line)] hover:border-[var(--accent)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* ================================================================
            TAB 1: 🎨 全程式 SVG Icon 說明中心（48 枚圖示）
           ================================================================ */}
        {activeTab === 'icons' && (
          <>
            <div className="px-4 py-2.5 border-b border-[var(--border-line)] bg-[#faf5e8] space-y-2">
              <div className="flex flex-wrap gap-1.5 text-[10px] citadel-sans text-[#6e604b]">
                <span className="px-2 py-0.5 rounded-full bg-white border border-[var(--border-line)]">
                  24×24 SVG · stroke 1.8
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white border border-[var(--border-line)]">
                  {locale === 'en' ? 'Touch ≥ 44×44px' : '觸控目標 ≥ 44×44px'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white border border-[var(--border-line)]">
                  {locale === 'en' ? 'Danger keeps text + 2-step confirm' : '危險操作保留文字＋二次確認'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white border border-[var(--border-line)]">
                  {locale === 'en' ? 'Long-press any icon to jump here' : '長按任一圖示可直達對應條目'}
                </span>
              </div>

              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tc('iconGuideSearch', locale)}
                className="w-full rounded-xl border border-[var(--border-line)] bg-white px-3 py-2 text-xs citadel-sans text-[#2a241c] outline-none focus:border-[var(--accent)]"
              />

              {recentIds.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <span className="text-[10px] citadel-sans text-[#6e604b] shrink-0">
                    {locale === 'en' ? 'Recent:' : '最近查詢：'}
                  </span>
                  {recentIds.map((id) => {
                    const meta = OMNI_ICON_REGISTRY.find((m) => m.id === id);
                    if (!meta) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => focusItem(id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-[var(--border-line)] text-[10.5px] citadel-sans text-[#2a241c] hover:border-[var(--accent)] shrink-0 cursor-pointer"
                      >
                        <OmniSvgIcon name={id} size={16} />
                        <span>{locale === 'en' ? meta.labelEn : meta.labelZh}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => setGroupFilter('all')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] citadel-sans font-semibold shrink-0 cursor-pointer transition ${
                    groupFilter === 'all'
                      ? 'bg-[#2a241c] text-[#ebd49a]'
                      : 'bg-white border border-[var(--border-line)] text-[#6e604b]'
                  }`}
                >
                  {locale === 'en' ? `All (${OMNI_ICON_REGISTRY.length})` : `全部 (${OMNI_ICON_REGISTRY.length})`}
                </button>
                {OMNI_ICON_GROUPS.map((g) => {
                  const count = OMNI_ICON_REGISTRY.filter((i) => i.group === g.id).length;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGroupFilter(g.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] citadel-sans font-semibold shrink-0 cursor-pointer transition ${
                        groupFilter === g.id
                          ? 'bg-[#00a8c6] text-white'
                          : 'bg-white border border-[var(--border-line)] text-[#6e604b]'
                      }`}
                    >
                      {locale === 'en' ? g.labelEn : g.labelZh} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {filtered.length === 0 ? (
                <div className="py-8 text-center text-xs citadel-sans text-[#6e604b]">
                  {tc('cmdEmpty', locale)}
                </div>
              ) : (
                filtered.map((item) => {
                  const isHi = activeHighlight === item.id;
                  return (
                    <div
                      key={item.id}
                      id={`guide-item-${item.id}`}
                      onClick={() => {
                        setActiveHighlight(item.id);
                        setRecentIds(recordRecentIcon(item.id));
                      }}
                      className={`flex items-start gap-3 p-3 rounded-xl border transition cursor-pointer ${
                        isHi
                          ? 'bg-[#fff9e6] border-2 border-[var(--gold-dark)] shadow-md'
                          : 'bg-[#fffdf7] border-[var(--border-line)] hover:border-[var(--accent)]'
                      }`}
                    >
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${
                          item.danger
                            ? 'bg-[#fff5f5] text-[#a82424] border-[#e3a3a3]'
                            : isHi
                              ? 'bg-[#00a8c6] text-white border-[#00829c]'
                              : 'bg-[#f6f0e2] text-[#2a241c] border-[var(--border-line)]'
                        }`}
                      >
                        <OmniSvgIcon name={item.id} size={28} filled={isHi} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center flex-wrap gap-1.5">
                          <span className="text-sm font-bold text-[#2a241c]">
                            {locale === 'en' ? item.labelEn : item.labelZh}
                          </span>
                          <code className="text-[10px] px-1.5 py-0.5 rounded bg-[#f0e6d2] text-[#6e604b]">
                            {item.id}
                          </code>
                          {item.danger && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#fee2e2] text-[#a82424] font-semibold citadel-sans">
                              {locale === 'en' ? 'Danger · Text + Confirm' : '危險・保留文字＋二次確認'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs citadel-sans text-[#2a241c]/85 mt-0.5">
                          {locale === 'en' ? item.descEn : item.descZh}
                        </p>
                        <div className="flex flex-wrap gap-2 mt-1 text-[10px] citadel-sans text-[#6e604b]">
                          <span>📍 {locale === 'en' ? item.locationEn : item.locationZh}</span>
                          <span>◈ {locale === 'en' ? item.statesEn : item.statesZh}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* ================================================================
            TAB 2: 🗺️ 完全冒險手冊・7 步新手 Onboarding 流程
           ================================================================ */}
        {activeTab === 'manual' && (
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {/* Onboarding 完成進度橫幅 */}
            <div className="rounded-xl border border-[var(--gold)] bg-gradient-to-r from-[#fffdf7] via-[#f8f1df] to-[#eaf8fb] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] citadel-sans font-bold text-[var(--accent-dark)] tracking-wider">
                    COMPLETE ADVENTURE MANUAL · NEW COURIER ONBOARDING
                  </div>
                  <div className="text-sm font-bold text-[#2a241c]">
                    🗺️ 特派員 7 步開荒啟航儀式（已完成 {doneSteps.length}/{ONBOARDING_STEPS.length}）
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#2a241c] text-[#ebd49a] text-xs font-bold citadel-sans tabular-nums">
                  {onboardingPct}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#e4d8be] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#c9a227] to-[#00a8c6] transition-all duration-300"
                  style={{ width: `${onboardingPct}%` }}
                />
              </div>
              <div className="text-[11px] citadel-sans text-[#6e604b]">
                依序勾選以下 7 步完成首日閉環，即可完整掌握《萬能元鑰・始源》從「晨間抽牌 → 3×5 出牌破局 → 雙星盤與血誓 → 神域放置 → 360° AI 雷達」的完整飛輪！
              </div>
            </div>

            {/* 每日四步核心循環圖解 */}
            <div className="rounded-xl border border-[var(--border-line)] bg-[#fffdf7] p-3 space-y-1.5">
              <div className="text-xs font-bold text-[var(--gold-dark)]">
                🔄 每日四步雙向出牌閉環
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10.5px] citadel-sans">
                {[
                  ['① 晨間抽牌', '1 張戰場環境＋3 張策略手牌，設定今日節奏'],
                  ['② 任務遭遇', '開啟任務時系統自動打出阻礙牌具象化阻力'],
                  ['③ 策略破局', '扣 💎 水晶出牌、扣 🔷 法力放雙星盤主動技'],
                  ['④ 神器星盤結算', '領 XP＋五大素質＋星盤碎片升級角色與神域'],
                ].map(([t, d]) => (
                  <div key={t} className="rounded-lg border border-[var(--border-line)] bg-[#faf5e8] p-2">
                    <div className="font-bold text-[#2a241c]">{t}</div>
                    <div className="text-[9.5px] text-[#6e604b] mt-0.5 leading-snug">{d}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* 7 步可勾選 Onboarding 清單 */}
            <div className="space-y-2">
              {ONBOARDING_STEPS.map((step) => {
                const checked = doneSteps.includes(step.id);
                return (
                  <div
                    key={step.id}
                    className={`rounded-xl border p-3 transition ${
                      checked
                        ? 'bg-emerald-50/70 border-emerald-400'
                        : 'bg-[#fffdf7] border-[var(--border-line)]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleOnboardingStep(step.id)}
                        aria-pressed={checked}
                        className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 cursor-pointer transition ${
                          checked
                            ? 'bg-emerald-600 border-emerald-700 text-white'
                            : 'bg-white border-[var(--gold-dark)] text-[var(--gold-dark)]'
                        }`}
                      >
                        {checked ? '✓' : step.stepNo}
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <div className={`text-xs font-bold ${checked ? 'line-through text-emerald-900' : 'text-[#2a241c]'}`}>
                            {locale === 'en' ? step.titleEn : step.titleZh}
                          </div>
                          <button
                            type="button"
                            onClick={() => focusItem(step.icon)}
                            title="點擊查看對應圖示說明"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#f6f0e2] border border-[var(--border-line)] text-[10px] citadel-sans text-[#2a241c] hover:border-[var(--accent)] shrink-0 cursor-pointer"
                          >
                            <OmniSvgIcon name={step.icon} size={16} />
                            <span>圖示</span>
                          </button>
                        </div>
                        <p className="text-[11px] citadel-sans text-[#2a241c]/85 mt-1 leading-relaxed">
                          {locale === 'en' ? step.summaryEn : step.summaryZh}
                        </p>
                        <div className="text-[10px] citadel-sans text-[var(--accent-dark)] mt-1">
                          {locale === 'en' ? step.tipEn : step.tipZh}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 快捷鍵與操作手感備忘 */}
            <div className="rounded-xl border border-[var(--border-line)] bg-[#fffdf7] p-3 space-y-1.5">
              <div className="text-xs font-bold text-[var(--gold-dark)]">⌨️ 鍵盤快捷鍵與觸控手勢</div>
              <div className="grid grid-cols-2 gap-1.5 text-[10.5px] citadel-sans text-[#2a241c]">
                <div>• <kbd className="px-1 rounded bg-[#ece2cc]">⌘K / Ctrl+K</kbd> 快速指令面板</div>
                <div>• <kbd className="px-1 rounded bg-[#ece2cc]">Alt+1 ~ 5</kbd> 切換五大主頁籤</div>
                <div>• <kbd className="px-1 rounded bg-[#ece2cc]">Alt+I</kbd> 開啟本說明中心</div>
                <div>• <kbd className="px-1 rounded bg-[#ece2cc]">長按圖示 0.5s</kbd> 直達該圖示條目</div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            TAB 3: 📖 遊戲攻略白皮書設定集（正典 + RPG 全系統收錄）
           ================================================================ */}
        {activeTab === 'whitepaper' && (
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs citadel-sans text-[#2a241c]">
            {/* 卷首正典宣告 */}
            <div className="rounded-xl border-2 border-[var(--gold-dark)] bg-gradient-to-br from-[#231d14] to-[#342a1d] text-[#f6f0e2] p-3.5 space-y-1">
              <div className="text-[9.5px] tracking-[2px] text-[#ebd49a] font-bold">
                OMNIKEY CITADEL × OMNICARD_TCG · OFFICIAL WHITEPAPER COMPENDIUM
              </div>
              <div className="text-base font-bold text-[#fef08a]">
                📖 《萬能元鑰・始源》遊戲攻略白皮書設定集
              </div>
              <div className="text-[10.5px] text-[#F5ECD7]/90 leading-relaxed">
                對齊 2026-12-23 DingJun 定版（正典倉庫 OmniCard_TCG main b26f4f4・規則 v2.2.0）與 OmniCitadel 生產力 RPG 完整系統。全書嚴格遵守正典用語：「奉獻」非「犧牲」、「封緘＝Seal」、「荷米斯 Hermes ≠ 荷魯斯 Horus」、「OMNI-CORE-01 是鑰匙而非人物」、「JunAiKey 不可被攻擊指定」。
              </div>
            </div>

            {/* 第一章：四大神域・五大可玩英雄與正典陣營框 */}
            <div className="rounded-xl border border-[var(--border-line)] bg-[#fffdf7] p-3 space-y-2">
              <div className="text-xs font-bold text-[var(--gold-dark)]">
                一、四大神域・五大陣營英雄星盤（全系統 300 節點）
              </div>
              <p className="text-[11px] text-[#6e604b] leading-relaxed">
                玩家固定扮演 <strong>HERO-01 荷米斯・萬能代理</strong>（本命星盤永久生效），並可透過主神供養與血誓同盟高舉四大盟軍旗讓萬能精靈化身主神，達成<strong>「本命 60 技能＋盟軍 60 技能」雙星盤同時疊加</strong>！各陣營框依正典四重無障礙編碼設計（主色 hex＋統一象牙副色 #F5ECD7／徽記底 #F7F0DC＋框形＋紋樣＋單字徽記）：
              </p>
              <div className="space-y-1.5">
                {HERO_FACTIONS.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 bg-[#faf5e8]"
                    style={{ borderColor: f.framePrimaryHex }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-6 h-6 rounded flex items-center justify-center font-extrabold text-xs shrink-0 border"
                        style={{
                          background: '#F7F0DC',
                          borderColor: f.framePrimaryHex,
                          color: f.framePrimaryHex,
                        }}
                      >
                        {f.sealChar}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-[11px] leading-snug break-words">
                          {f.heroCode} {f.heroName} ({f.cardCode} · {f.cardStats})
                        </div>
                        <div className="text-[10px] text-[#6e604b] leading-snug break-words">
                          {f.realmName}・{f.factionName} · {f.sealShape}/{f.framePattern} · {f.framePrimaryHex} · 信物：{f.relicToken}
                        </div>
                      </div>
                    </div>
                    <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-white border border-[var(--border-line)] shrink-0">
                      {f.isPlayerMain ? '本命主角' : '血誓盟軍'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 第二章：主角五大任務素質與反掛機鐵則 */}
            <div className="rounded-xl border border-[var(--border-line)] bg-[#fffdf7] p-3 space-y-2">
              <div className="text-xs font-bold text-[var(--gold-dark)]">
                二、主角五大 RPG 素質、任務自動印記與真實 XP 鐵則
              </div>
              <div className="rounded-lg bg-amber-50 border border-amber-300 px-2.5 py-1.5 text-[10.5px] text-amber-950 font-semibold">
                ⚖️ 核心鐵則：主角 EXP 只能透過使用程式獨有功能（任務簽收、遭遇戰、番茄遠征、OmniNote 筆記、日誌、奉獻契約、習慣打卡、符文集成）獲得；四大神域被動放置與離線巡航只產出碎片與資源，絕不送免費主角 XP！
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {(['str', 'vit', 'int', 'wis', 'luk'] as const).map((k) => {
                  const m = HERO_STAT_META[k];
                  return (
                    <div key={k} className="rounded-lg border border-[var(--border-line)] bg-[#faf5e8] px-2.5 py-1.5">
                      <div className="font-bold text-[11px]" style={{ color: m.color }}>
                        {m.glyph} {m.code} {m.name}（{m.taskTypeLabel}）
                      </div>
                      <div className="text-[10px] text-[#6e604b]">{m.taskSourceHint}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 第三章：六式奧義（TCG 正典表） */}
            <div className="rounded-xl border border-[var(--border-line)] bg-[#fffdf7] p-3 space-y-1.5">
              <div className="text-xs font-bold text-[var(--gold-dark)]">
                三、OmniCard_TCG 六式奧義（真・善・美・信・通・終始）
              </div>
              <div className="text-[10px] text-[#6e604b]">
                共通發動條件：場上有己方 JunAiKey，且己方主堡 ≤ 15 或對手主堡 ≤ 10，支付費用；每局至多 1 次。
              </div>
              <div className="space-y-1">
                {SIX_SECRET_ARTS.map((art) => (
                  <div key={art.order} className="flex items-center justify-between gap-2 rounded-lg bg-[#faf5e8] px-2 py-1 text-[10.5px]">
                    <span className="font-bold shrink-0">
                      {art.order}【{art.name}】({art.cost}費)
                    </span>
                    <span className="text-[#6e604b] text-right">{art.effect}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 第四章：六種正典徽記框形語言 */}
            <div className="rounded-xl border border-[var(--border-line)] bg-[#fffdf7] p-3 space-y-1.5">
              <div className="text-xs font-bold text-[var(--gold-dark)]">
                四、正典陣營框語言（六種徽記框形 × 六種紋樣 × 四重無障礙編碼）
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {SIX_SEAL_SHAPES.map((s) => (
                  <div key={s.shape} className="rounded-lg border border-[var(--border-line)] bg-[#faf5e8] p-2">
                    <div className="font-bold text-[10.5px] text-[#2a241c]">{s.shape}</div>
                    <div className="text-[10px] text-[var(--accent-dark)]">含義：{s.meaning}</div>
                    <div className="text-[9.5px] text-[#6e604b]">適用：{s.factions}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* 第五章：雙能量、3×5 戰術矩陣、神域放置、難易度與 AI 系統 */}
            <div className="rounded-xl border border-[var(--border-line)] bg-[#fffdf7] p-3 space-y-1.5">
              <div className="text-xs font-bold text-[var(--gold-dark)]">
                五、核心生產力 RPG 系統總覽
              </div>
              <ul className="space-y-1 text-[11px] leading-relaxed text-[#2a241c]/90">
                <li>• <strong>3×5 戰術矩陣</strong>：前排 5 格（同時執行佇列上限 5）＋ 中排 5 格（支援追蹤）＋ 後排 5 格（軌道滯空）。</li>
                <li>• <strong>雙能量引擎</strong>：💎 元素水晶（上限 12，離線 1/分、在線 2 倍 1/30 秒，用於出牌與召喚）與 🔷 精靈法力（上限 10，離線 1/2 分、在線 1/分，用於施放雙星盤主動技）。</li>
                <li>• <strong>四大難易度（v11.3）</strong>：🕊️ 聖域 0.8×（策略手牌免水晶）／⚖️ 標準 1.0×／⚔️ 破局遠征 1.35×（敵牌 +1）／🔥 創世試煉 1.75×（星盤碎片 ×2）。</li>
                <li>• <strong>四大神域建設（v9.0）</strong>：奧林匹斯燈塔（✨ 元素碎片）、瓦爾哈拉反應爐（⚡ 產能）、星辰古國方尖碑（✦ 星輝）、高天原千本鳥居（◈ 魂能），離線最多累積 8 小時。</li>
                <li>• <strong>萬能精靈 360° 全盤 AI 腦</strong>：涵蓋全系統 11 模組即時診斷（了解度 100%），一鍵提供最佳策略、下一步、戰況結算與全卡池解析。</li>
                <li>• <strong>完整卡池與底層核心</strong>：雙池 Standard 192 張（維度信使 124＋OmniCard 68）＋ CC01 24＝216 張、63×88mm 300DPI（12/48/28/12 版式）、8 大神器改寫 UI、6 格異界符文、OmniNote 第二大腦，以及底層「無中生有」12 部無字天書＋SHA-256 Merkle 真相鎖！</li>
              </ul>
              <div className="text-[10px] text-[#6e604b] pt-1 border-t border-[var(--border-line)]">
                📚 完整長篇文件已收錄於倉庫：<code>docs/ICON_DESIGN_PLAN_AND_ADVENTURE_MANUAL.md</code> 與 <code>docs/OMNIKEY_GAME_GUIDE_WHITEPAPER.md</code>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
