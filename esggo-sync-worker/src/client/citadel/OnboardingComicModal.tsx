import React, { useEffect, useState } from 'react';
import type { RpgAppState } from '../rpgStore';
import { useSwipeNav } from '../useSwipeNav';

export interface OnboardingComicChapter {
  readonly stage: 1 | 2 | 3 | 4 | 5 | 6;
  readonly actLabel: string;
  readonly title: string;
  readonly speakerCode: string;
  readonly speakerName: string;
  readonly domainFaction: string;
  readonly frameColor: string;
  readonly badgeChar: string;
  readonly badgeShape: 'arch' | 'square' | 'diamond' | 'circle';
  readonly artPath: string;
  readonly comicLine: string;
  readonly subCaption: string;
  readonly unlockTitle: string;
  readonly unlockItems: readonly string[];
  readonly rewardText: string;
  readonly targetTab?: 'hub' | 'quests' | 'oaths' | 'chronicle' | 'seals';
}

export const ONBOARDING_COMIC_CHAPTERS: readonly OnboardingComicChapter[] = [
  {
    stage: 1,
    actLabel: '序章 · ACT 01',
    title: '萬能精靈甦醒・元鑰契約',
    speakerCode: 'GENIE-00',
    speakerName: '萬能精靈・OmniGenie',
    domainFaction: '創世中樞 · 鑰匙共鳴',
    frameColor: '#00829c',
    badgeChar: '鑰',
    badgeShape: 'diamond',
    artPath: 'art/genie-00.webp',
    comicLine:
      '「歡迎回到主堡！萬能元鑰核心 OMNI-CORE-01 已與你共振。記住我們的鐵則——以策略化解摩擦力，每天先做一次晨間燈塔校準，就能點亮今日戰場環境！」',
    subCaption: '新藝術漫畫導引 · 逐步開放 1/6',
    unlockTitle: '本幕開放：主堡中樞 ＋ 晨間燈塔校準',
    unlockItems: [
      '☀️ 每日燈塔校準（抽今日環境卡＋3 張策略手牌）',
      '💎 雙能量引擎（在線使用 2× 回復水晶與法力）',
    ],
    rewardText: '通關獎勵：+10 ❖ 元素碎片 · +3 ✪ 星盤碎片 · +5 💎 水晶',
    targetTab: 'hub',
  },
  {
    stage: 2,
    actLabel: '第一幕 · ACT 02',
    title: '荷米斯出勤・2×2 艾森豪四象限',
    speakerCode: 'HERO-01',
    speakerName: '荷米斯・萬能代理 (Hermes)',
    domainFaction: '奧林匹斯神域 · 光輝陣營 · 費3 攻3 血3',
    frameColor: '#c9a227',
    badgeChar: '光',
    badgeShape: 'arch',
    artPath: 'art/hero-01-hermes.webp',
    comicLine:
      '「信使從不被雜事淹沒！把待辦放進 2×2 四象限：Q1 前排攻堅直取 1.2× XP 與星盤碎片；Q2 排程藍圖拿 +15 ❖；Q3 用 1 💧 快速壓縮；無意義瑣事丟進 Q4 一鍵斷捨離還能倒賺 +10 ❖！」',
    subCaption: '信物：羽翼刺針手杖 · 拱形放射紋',
    unlockTitle: '本幕開放：2×2 艾森豪四象限戰術板',
    unlockItems: [
      '🔥 Q1 重要緊急（1.2× XP＋✪星盤）＆ ✦ Q2 藍圖（+15 ❖）',
      '⚡ Q3 後排委派（1💧 快清）＆ 🍃 Q4 斷捨離歸檔（+10 ❖）',
    ],
    rewardText: '通關獎勵：+10 ❖ 元素碎片 · +3 ✪ 星盤碎片 · +5 💎 水晶',
    targetTab: 'quests',
  },
  {
    stage: 3,
    actLabel: '第二幕 · ACT 03',
    title: '雅典娜防線・動態出牌遭遇戰',
    speakerCode: 'HERO-02',
    speakerName: '雅典娜 (Athena, Aegis Tactician)',
    domainFaction: '奧林匹斯神域 · 秩序陣營 · 費5 攻2 血8',
    frameColor: '#1e3a8a',
    badgeChar: '序',
    badgeShape: 'square',
    artPath: 'art/hero-02-athena.webp',
    comicLine:
      '「面對艱難任務別硬扛——點擊任一象限任務發起遭遇戰！系統會具象化你的心理阻礙，你可以打出【協議覆寫】降維成 15 分鐘微版，或【劍氣拔刀】2 分鐘破冰啟動！」',
    subCaption: '信物：埃癸斯神盾 · 方形格紋',
    unlockTitle: '本幕開放：遭遇戰出牌破局 ＋ 奉獻契約 ＋ 零度潛行番茄鐘',
    unlockItems: [
      '⚔️ 點擊四象限任務立即迎戰，善用手牌與聖域免耗保護',
      '🔥 7 日奉獻契約與 25 分鐘零度潛行專注回復法力',
    ],
    rewardText: '通關獎勵：+10 ❖ 元素碎片 · +3 ✪ 星盤碎片 · +5 💎 水晶',
    targetTab: 'oaths',
  },
  {
    stage: 4,
    actLabel: '第三幕 · ACT 04',
    title: '機甲索爾・五大素質與 300 節點星盤',
    speakerCode: 'HERO-14',
    speakerName: '機甲索爾 (Mecha Thor)',
    domainFaction: '瓦爾哈拉神域 · 雷霆陣營 · 費5 攻6 血5',
    frameColor: '#2563eb',
    badgeChar: '雷',
    badgeShape: 'diamond',
    artPath: 'art/hero-14-thor.webp',
    comicLine:
      '「真正的成長來自真實行動！每次完成任務會自動抓取星盤印記，依性質鍛鍊 STR/VIT/INT/WIS/LUK 五大素質。拿元素碎片供養主神、締結血誓同盟，就能點亮 300 節點雙英雄星盤！」',
    subCaption: '信物：雷霆重錘 · 菱形斜紋',
    unlockTitle: '本幕開放：五大英雄 300 節點雙星盤 ＋ 血誓同盟',
    unlockItems: [
      '🌌 本命荷米斯星盤 ＋ 任選一位盟軍主神星盤雙重疊加',
      '🩸 締結雅典娜／索爾／量子拉／天照血誓同盟解鎖專屬主動技',
    ],
    rewardText: '通關獎勵：+10 ❖ 元素碎片 · +3 ✪ 星盤碎片 · +5 💎 水晶',
    targetTab: 'hub',
  },
  {
    stage: 5,
    actLabel: '第四幕 · ACT 05',
    title: '量子拉・四大神域建設與萬能智庫',
    speakerCode: 'HERO-09',
    speakerName: '量子拉 (Quantum Ra)',
    domainFaction: '赫利奧波利斯神域 · 太陽船陣營 · 費7 攻6 血7',
    frameColor: '#b45309',
    badgeChar: '陽',
    badgeShape: 'diamond',
    artPath: 'art/hero-09-ra.webp',
    comicLine:
      '「太陽船日夜巡航不止。升級四大神域建築，即使離線也會持續凝聚元素碎片、星輝與魂能！把靈感寫進萬能筆記 OmniNote，用 AI 編撰器與萬能標籤鑄成你的第二大腦。」',
    subCaption: '信物：黃金方尖碑 · 菱形斜紋',
    unlockTitle: '本幕開放：四大神域被動放置 ＋ 萬能智庫 OmniNote',
    unlockItems: [
      '🏛️ 奧林匹斯／瓦爾哈拉／星辰古國／高天原離線巡航收益',
      '🧠 萬能筆記 AI 編撰器、萬能標籤與知識分身檢索',
    ],
    rewardText: '通關獎勵：+10 ❖ 元素碎片 · +3 ✪ 星盤碎片 · +5 💎 水晶',
    targetTab: 'chronicle',
  },
  {
    stage: 6,
    actLabel: '終章 · ACT 06',
    title: '天照大御神・異界符文與雲端全同調',
    speakerCode: 'HERO-15',
    speakerName: '天照大御神 (Amaterasu)',
    domainFaction: '高天原神域 · 日輪陣營 · 費7 攻5 血7',
    frameColor: '#dc2626',
    badgeChar: '輪',
    badgeShape: 'circle',
    artPath: 'art/hero-15-amaterasu.webp',
    comicLine:
      '「八咫鏡已照亮全維度！現在為你解鎖聖典寶庫中的 124 正典圖鑑、六大異界符文、Supabase 免費層跨裝置雲端中樞，以及 JunAiKey 個人工作生產台。願你的每一天都如光輝般從容！」',
    subCaption: '信物：八咫鏡 · 圓形放射紋',
    unlockTitle: '終章全解鎖：聖典寶庫 ＋ 異界符文 ＋ Supabase 雲端中樞',
    unlockItems: [
      '🔮 六大異界符文插槽（Gmail/Calendar/Notion/Drive/Edge）',
      '☁️ Supabase 免費層全應用（Auth/跨裝置存檔/Realtime/Storage/Edge AI）',
    ],
    rewardText: '終章大禮包：+50 ❖ 元素碎片 · +15 ✪ 星盤碎片 · +20 💎 水晶',
    targetTab: 'seals',
  },
];

interface OnboardingComicModalProps {
  readonly open: boolean;
  readonly state: RpgAppState;
  readonly initialStage?: number;
  readonly onAdvanceStage: (nextStage: number) => void;
  readonly onCompleteAll: () => void;
  readonly onJumpTab?: (tab: 'hub' | 'quests' | 'oaths' | 'chronicle' | 'seals') => void;
  readonly onClose: () => void;
}

export const OnboardingComicModal: React.FC<OnboardingComicModalProps> = ({
  open,
  state,
  initialStage,
  onAdvanceStage,
  onCompleteAll,
  onJumpTab,
  onClose,
}) => {
  const unlockedStage = Math.max(1, Math.min(6, state.onboardingStage ?? 1));
  const [viewingStage, setViewingStage] = useState<number>(initialStage ?? unlockedStage);

  useEffect(() => {
    if (open) {
      setViewingStage(Math.max(1, Math.min(6, initialStage ?? unlockedStage)));
    }
  }, [open, initialStage, unlockedStage]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const swipeHandlers = useSwipeNav({
    disabled: !open,
    onSwipeLeft: () => setViewingStage((s) => Math.min(6, s + 1)),
    onSwipeRight: () => setViewingStage((s) => Math.max(1, s - 1)),
  });

  if (!open) return null;

  const chapter =
    ONBOARDING_COMIC_CHAPTERS.find((c) => c.stage === viewingStage) ??
    ONBOARDING_COMIC_CHAPTERS[0]!;
  const isCleared = state.onboardingCompleted || viewingStage < unlockedStage;

  const shapeRadius =
    chapter.badgeShape === 'circle'
      ? 'rounded-full'
      : chapter.badgeShape === 'arch'
        ? 'rounded-t-lg rounded-b-[2px]'
        : chapter.badgeShape === 'diamond'
          ? 'rounded-[3px] rotate-45'
          : 'rounded-[2px]';

  const handleConfirmStep = () => {
    if (chapter.stage < 6) {
      const next = chapter.stage + 1;
      onAdvanceStage(next);
      setViewingStage(next);
    } else {
      onAdvanceStage(6);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[140] bg-[#14100b]/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 citadel-fade"
      role="dialog"
      aria-modal="true"
      aria-label="萬能元鑰・新藝術漫畫新手啟程導覽"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* 新藝術雙金框漫畫捲軸卡片（#F5ECD7 象牙底 ＋ #c9a227 古金外框，支援左右滑翻頁） */}
      <div
        {...swipeHandlers}
        className="w-full max-w-[680px] max-h-[92dvh] flex flex-col rounded-[24px] p-[6px] shadow-2xl overflow-hidden"
        style={{
          background: `linear-gradient(155deg, ${chapter.frameColor}, #f5ecd7 55%, ${chapter.frameColor})`,
        }}
      >
        <div className="flex-1 flex flex-col rounded-[19px] border-2 border-[#c9a14a] bg-[#f7f0dc] text-[#2a241c] overflow-hidden">
          {/* 頂部漫畫分鏡標題列 ＋ 6 幕進度章戳 */}
          <div className="px-3.5 py-2.5 border-b border-[#c9a14a]/50 bg-gradient-to-b from-[#fffdf7] to-[#f3e8cf] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-7 h-7 flex items-center justify-center text-xs font-bold border-2 shrink-0 ${shapeRadius}`}
                  style={{
                    borderColor: chapter.frameColor,
                    backgroundColor: '#f7f0dc',
                    color: chapter.frameColor,
                  }}
                >
                  <span className={chapter.badgeShape === 'diamond' ? '-rotate-45' : ''}>
                    {chapter.badgeChar}
                  </span>
                </span>
                <div className="min-w-0">
                  <div
                    className="text-[10px] citadel-sans font-bold tracking-[2px]"
                    style={{ color: chapter.frameColor }}
                  >
                    {chapter.actLabel} · {chapter.speakerCode}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-[#2a241c] truncate">
                    {chapter.title}
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {!state.onboardingCompleted && (
                  <button
                    type="button"
                    onClick={() => {
                      onCompleteAll();
                      onClose();
                    }}
                    className="px-2 py-1 rounded-lg border border-[#8f6b28]/50 bg-[#fffdf7] hover:bg-[#ebd49a]/40 text-[10.5px] citadel-sans font-bold text-[#6e521b] cursor-pointer"
                  >
                    跳過全解鎖
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="關閉漫畫導覽"
                  className="w-8 h-8 rounded-full border border-[#8f6b28]/50 bg-[#fffdf7] hover:bg-[#ebd49a]/40 text-sm font-bold text-[#2a241c] cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* 6 幕逐步開放時間軸選擇器 */}
            <div className="grid grid-cols-6 gap-1">
              {ONBOARDING_COMIC_CHAPTERS.map((c) => {
                const active = c.stage === viewingStage;
                const unlocked = state.onboardingCompleted || c.stage <= unlockedStage;
                return (
                  <button
                    key={c.stage}
                    type="button"
                    onClick={() => setViewingStage(c.stage)}
                    className={`py-1 px-1 rounded-lg text-[10px] citadel-sans font-bold border transition cursor-pointer flex items-center justify-center gap-0.5 ${
                      active
                        ? 'bg-[#2a241c] text-[#f6f0e2] border-[#c9a14a] shadow-sm'
                        : unlocked
                          ? 'bg-[#fffdf7] text-[#2a241c] border-[#c9a14a]/60 hover:bg-[#ebd49a]/35'
                          : 'bg-[#ebe2cc]/70 text-[#8b7a5e] border-[#c9a14a]/30'
                    }`}
                  >
                    <span>{unlocked ? (state.onboardingCompleted || c.stage < unlockedStage ? '✓' : '★') : '🔒'}</span>
                    <span>幕{c.stage}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 漫畫主分鏡區：左／上為官方新藝術角色漫畫卡面，右／下為漫畫對話氣泡與本幕解鎖清單 */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4">
            <div className="grid sm:grid-cols-12 gap-3.5 items-start">
              {/* 官方新藝術英雄漫畫立繪框 */}
              <div className="sm:col-span-5 flex flex-col items-center">
                <div
                  className="w-[210px] sm:w-full max-w-[240px] rounded-[16px] p-1 shadow-lg border-2 bg-[#f7f0dc]"
                  style={{ borderColor: chapter.frameColor }}
                >
                  <img
                    src={chapter.artPath}
                    alt={`${chapter.speakerCode} ${chapter.speakerName}`}
                    className="w-full h-auto rounded-[12px] object-cover block"
                    loading="eager"
                  />
                </div>
                <div className="mt-1.5 text-center">
                  <div className="text-xs font-bold text-[#2a241c]">{chapter.speakerName}</div>
                  <div className="text-[10px] citadel-sans text-[#6e604b]">
                    {chapter.domainFaction}
                  </div>
                </div>
              </div>

              {/* 漫畫對白氣泡 ＋ 本幕逐步解鎖功能 */}
              <div className="sm:col-span-7 space-y-3">
                {/* 漫畫風格羊皮紙對話框 */}
                <div className="relative rounded-2xl border-2 border-[#2a241c] bg-[#fffdf8] p-3.5 shadow-[4px_4px_0_rgba(42,36,28,0.18)]">
                  <div
                    className="inline-block text-[10px] citadel-sans font-bold px-2 py-0.5 rounded-full mb-1.5 border"
                    style={{
                      color: chapter.frameColor,
                      borderColor: `${chapter.frameColor}66`,
                      backgroundColor: `${chapter.frameColor}12`,
                    }}
                  >
                    💬 {chapter.speakerCode} · {chapter.subCaption}
                  </div>
                  <p className="text-[13px] leading-relaxed font-medium text-[#2a241c]">
                    {chapter.comicLine}
                  </p>
                </div>

                {/* 本幕逐步解鎖功能卡片 */}
                <div className="rounded-xl border border-[#c9a14a] bg-[#fffdf7]/90 p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#8f6b28]">
                      🔓 {chapter.unlockTitle}
                    </span>
                    <span
                      className={`text-[10px] citadel-sans font-bold px-2 py-0.5 rounded-full ${
                        isCleared
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-400'
                          : 'bg-amber-100 text-amber-900 border border-amber-400'
                      }`}
                    >
                      {isCleared ? '已解鎖' : '待開啟'}
                    </span>
                  </div>
                  <ul className="space-y-1 text-[11.5px] citadel-sans text-[#4a3e2c]">
                    {chapter.unlockItems.map((item) => (
                      <li key={item} className="leading-snug">
                        {item}
                      </li>
                    ))}
                  </ul>
                  <div className="pt-1 border-t border-[#c9a14a]/35 text-[10.5px] citadel-sans font-bold text-[#006f85]">
                    🎁 {chapter.rewardText}
                  </div>
                </div>

                {/* 行動列：前往體驗本幕功能 ／ 完成並推進下一幕 */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={handleConfirmStep}
                    className="flex-1 min-w-[160px] py-2.5 px-3 rounded-xl border-2 border-[#8f6b28] bg-gradient-to-r from-[#d7b462] to-[#a97d28] text-white text-xs font-bold shadow cursor-pointer hover:brightness-105"
                  >
                    {chapter.stage < 6
                      ? `✦ 完成第 ${chapter.stage} 幕・解鎖下一幕 →`
                      : state.onboardingCompleted
                        ? '✦ 完成重溫・返回主堡'
                        : '👑 領取終章大禮包並全解鎖！'}
                  </button>
                  {chapter.targetTab && onJumpTab && (
                    <button
                      type="button"
                      onClick={() => {
                        if (chapter.stage > unlockedStage) onAdvanceStage(chapter.stage);
                        onJumpTab(chapter.targetTab!);
                        onClose();
                      }}
                      className="py-2.5 px-3 rounded-xl border border-[#8f6b28]/60 bg-[#fffdf7] hover:bg-[#ebd49a]/40 text-[#2a241c] text-xs citadel-sans font-bold cursor-pointer"
                    >
                      立即前往體驗 ›
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
