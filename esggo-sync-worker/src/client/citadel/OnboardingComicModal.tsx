import React, { useEffect, useState } from 'react';
import { ONBOARDING_CHAPTER_FIXED_CARDS, type RpgAppState } from '../rpgStore';
import { getCatalogCardArtworkUrl, OMNI_SPRITE_GUIDE_ART } from '../tcgCardArtwork';
import { getPrimaryFactionFrame } from '../tcgFactionFrames';
import { useSwipeNav } from '../useSwipeNav';
import { LongPressZoomCard } from './CardZoomLightbox';
import { FactionFrameBadge } from './FactionFrameBadge';
import {
  exportOnboardingComicPagePng,
  ONBOARDING_FOUR_PANEL_PAGES,
} from './onboardingComicStripData';

const COMIC_CARD_FACTION_MAP: Readonly<Record<string, string>> = {
  'OMNI-CORE-01': '創世中樞',
  'DC01-001': '光輝陣營',
  'DC01-002': '光輝陣營',
  'DC01-003': '光輝陣營',
  'DC01-004': '光輝陣營',
  'DC01-006': '光輝陣營',
  'DC01-008': '光輝陣營',
  'DC01-009': '光輝陣營',
  'DC01-011': '秩序陣營',
  'DC01-013': '秩序陣營',
  'DC01-014': '秩序陣營',
  'DC01-017': '日光陣營',
  'DC01-023': '光輝陣營',
  'DC01-032': '光輝陣營',
  'DC01-033': '光輝陣營',
  'DC05-003': '聖域陣營',
  'OM01-002': '創世病毒',
  'NS01-003': '瓦爾哈拉',
  'EG01-001': '星辰古國',
  'EG01-015': '光輝·跨界',
  'TK01-001': '高天原幕府',
};

export interface ConceptDiffRow {
  readonly pair: string;
  readonly explain: string;
}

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
  readonly practiceGoal: string;
  readonly practiceHint: string;
  readonly diffs: readonly ConceptDiffRow[];
  readonly targetTab: 'hub' | 'quests' | 'oaths' | 'chronicle' | 'seals';
  readonly targetAction?: 'checkin' | 'quests' | 'encounter' | 'starchart' | 'domains_or_note' | 'cloud_or_runes';
}

export const ONBOARDING_COMIC_CHAPTERS: readonly OnboardingComicChapter[] = [
  {
    stage: 1,
    actLabel: '第 1 話 · 序章',
    title: '萬能精靈甦醒・雙能量與難易度',
    speakerCode: 'GENIE-00',
    speakerName: '萬能精靈・OmniGenie',
    domainFaction: '創世中樞 · 鑰匙共鳴',
    frameColor: '#00829c',
    badgeChar: '鑰',
    badgeShape: 'diamond',
    artPath: 'art/genie-00.webp',
    comicLine:
      '「歡迎成為維度信使！你手中是母牌 OMNI-CORE-01（鑰匙本身）。先別急著記一堆功能——我們一話學一招，每話都會送你固定基本卡，6 話結束就湊齊一整套可開打的牌組！現在先點『☀️ 每日燈塔校準』開啟今日戰場吧！」',
    subCaption: '新藝術漫畫導引 · 逐步開放 1/6',
    unlockTitle: '開放：主堡中樞 ＋ 每日燈塔校準 ＋ 四大難易度',
    practiceGoal: '在主堡中樞點擊「☀️ 每日燈塔校準」完成首日啟動',
    practiceHint: '👉 點上方【☀️ 每日燈塔校準】，抽取今日環境卡並領取首張策略卡！',
    diffs: [
      {
        pair: '💎 元素水晶 vs. 🔷 精靈法力',
        explain: '出策略手牌／召喚萬能卡扣 💎水晶；施放星盤主動技／Q3 快清扣 🔷法力。在線使用每 30 秒 2× 回復（離線 1 分鐘 +1）。',
      },
      {
        pair: '🕊️ 聖域 0.8× vs. ⚡ 標準 vs. 🔥 破局/創世',
        explain: '累了切「聖域」享手牌 0💧免耗且不扣封緘；想衝刺切「破局/創世」賺高倍率 XP 與雙倍星盤碎片。',
      },
    ],
    targetTab: 'hub',
    targetAction: 'checkin',
  },
  {
    stage: 2,
    actLabel: '第 2 話 · 四象限',
    title: '荷米斯出勤・2×2 艾森豪四象限',
    speakerCode: 'HERO-01',
    speakerName: '荷米斯・萬能代理 (Hermes)',
    domainFaction: '奧林匹斯神域 · 光輝陣營 · 費3 攻3 血3',
    frameColor: '#c9a227',
    badgeChar: '光',
    badgeShape: 'arch',
    artPath: 'art/hero-01-hermes.webp',
    comicLine:
      '「信使絕不被雜事淹沒！我們把待辦做成手機最好按的 2×2 四象限：該先做的、該排程的、該快清的、該丟掉的，各自對應完全不同的獎勵與消耗！現在去部署你的第 1 件 Q1 特急件吧！」',
    subCaption: '信物：羽翼刺針手杖 · 拱形放射紋',
    unlockTitle: '開放：2×2 艾森豪四象限戰術板（底欄第 2 格）',
    practiceGoal: '前往「四象限 2×2」點「＋ 部署至 Q1」建立你的第 1 件任務',
    practiceHint: '👉 點左上紅色框【＋ 部署至 Q1】，輸入一件今日待辦並按下「📌 部署至 2×2 四象限」！',
    diffs: [
      {
        pair: '🔥 Q1 重要緊急 vs. ✦ Q2 重要不緊急',
        explain: 'Q1 立刻攻堅享 1.2× XP ＋ +3 ✪星盤碎片；Q2 長期藍圖配番茄專注額外領 +15 ❖元素碎片。',
      },
      {
        pair: '⚡ Q3 緊急不重要 vs. 🍃 Q4 不緊急不重要',
        explain: 'Q3 突發雜事可花 1💧快速壓縮（高難度積壓 ≥2 會觸發雜訊）；Q4 無意義瑣事按「🍃 斷捨離」刪除倒賺 +10 ❖！',
      },
    ],
    targetTab: 'quests',
    targetAction: 'quests',
  },
  {
    stage: 3,
    actLabel: '第 3 話 · 破局戰',
    title: '雅典娜防線・遭遇戰破局與奉獻契約',
    speakerCode: 'HERO-02',
    speakerName: '雅典娜 (Athena, Aegis Tactician)',
    domainFaction: '奧林匹斯神域 · 秩序陣營 · 費5 攻2 血8',
    frameColor: '#1e3a8a',
    badgeChar: '序',
    badgeShape: 'square',
    artPath: 'art/hero-02-athena.webp',
    comicLine:
      '「明知該做卻拖延？別硬撐！點任務上的『⚔️ 迎戰』進入遭遇戰——系統會把心理阻力變成敵牌，你打出剛拿到的【協議覆寫】就能降維成 15 分鐘微版，破敵簽收還倒賺完美破局加成！」',
    subCaption: '信物：埃癸斯神盾 · 方形格紋',
    unlockTitle: '開放：動態出牌遭遇戰 ＋ 奉獻契約＆番茄鐘（底欄第 3 格）',
    practiceGoal: '點擊 Q1 任務「⚔️ 迎戰」，打出 1 張手牌並按下「簽收勝利」',
    practiceHint: '👉 在四象限點任務上的【⚔️ 迎戰】→ 打出 1 張策略手牌 → 按【簽收】完成首勝！',
    diffs: [
      {
        pair: '⚔️ 遭遇戰迎戰 vs. 直接簽收',
        explain: '直接簽收領基礎獎；點迎戰打手牌拆解阻力，清光敵牌享「完美破局 +20% XP＋返還水晶與法力」。',
      },
      {
        pair: '🔥 奉獻契約 vs. 💧 姿態連鎖 vs. 封緘免疫',
        explain: '契約鎖定 7 日大目標、姿態累積每日習慣、番茄鐘補法力；標準模式連延 2 次後第 3 次自動「封緘免疫」絕不死鎖。',
      },
    ],
    targetTab: 'quests',
    targetAction: 'encounter',
  },
  {
    stage: 4,
    actLabel: '第 4 話 · 星盤樹',
    title: '機甲索爾・五大素質、三碎片與雙星盤',
    speakerCode: 'HERO-14',
    speakerName: '機甲索爾 (Mecha Thor)',
    domainFaction: '瓦爾哈拉神域 · 雷霆陣營 · 費5 攻6 血5',
    frameColor: '#2563eb',
    badgeChar: '雷',
    badgeShape: 'diamond',
    artPath: 'art/hero-14-thor.webp',
    comicLine:
      '「別把三種碎片搞混了！每個真實行動都會自動抓取星盤印記鍛鍊你的 STR/VIT/INT/WIS/LUK 五大素質。拿元素碎片供養與血誓同盟、拿星盤碎片點亮 300 節點雙星盤，戰力直接翻倍！」',
    subCaption: '信物：雷霆重錘 · 菱形斜紋',
    unlockTitle: '開放：五大英雄 300 節點雙星盤 ＋ 血誓同盟',
    practiceGoal: '打開右上角「🌌 英雄星盤」，點亮 1 個星盤節點或供養主神',
    practiceHint: '👉 點頂部【🌌 英雄星盤】按鈕，點亮 1 個技能節點（或體驗供養／血誓同盟）！',
    diffs: [
      {
        pair: '✨ 元素碎片 vs. 🌠 星盤碎片 vs. ✦ 星輝',
        explain: '✨元素碎片＝供養主神＆締結血誓；🌠星盤碎片＝點亮 60 技星盤節點；✦星輝＝抽卡與換神器，三者分工明確。',
      },
      {
        pair: '本命荷米斯星盤 vs. 血誓盟軍星盤',
        explain: '荷米斯本命星盤常駐，高舉雅典娜／索爾／量子拉／天照任一盟軍旗後，精靈化身主神讓兩套星盤能力同時疊加！',
      },
    ],
    targetTab: 'hub',
    targetAction: 'starchart',
  },
  {
    stage: 5,
    actLabel: '第 5 話 · 神域智庫',
    title: '量子拉・四大神域放置與萬能智庫',
    speakerCode: 'HERO-09',
    speakerName: '量子拉 (Quantum Ra)',
    domainFaction: '赫利奧波利斯神域 · 太陽船陣營 · 費7 攻6 血7',
    frameColor: '#b45309',
    badgeChar: '陽',
    badgeShape: 'diamond',
    artPath: 'art/hero-09-ra.webp',
    comicLine:
      '「太陽船在你離線時依然持續巡航！升級四大神域建築就能自動產出元素碎片、產能、星輝與魂能；同時把靈感貼進『萬能筆記 OmniNote』，AI 編撰器會自動抓標題加萬能標籤，養出你的第二大腦！」',
    subCaption: '信物：黃金方尖碑 · 菱形斜紋',
    unlockTitle: '開放：四大神域被動放置 ＋ 萬能智庫 OmniNote（底欄第 4 格）',
    practiceGoal: '在主堡領取／升級 1 次四大神域，或至萬能智庫存下第 1 篇筆記',
    practiceHint: '👉 試試【向右滑換頁】到萬能智庫寫 1 篇筆記，或在主堡領取／升級 1 次四大神域！',
    diffs: [
      {
        pair: '🏛️ 四大神域建築差異',
        explain: '奧林匹斯產 ✨元素碎片、瓦爾哈拉產 ⚡產能（升級用）、星辰古國聚 ✦星輝、高天原聚 ◈魂能（換盟軍旗與逆風韌性）。',
      },
      {
        pair: '🧠 萬能筆記 OmniNote vs. 📜 主堡日誌',
        explain: 'OmniNote 用 AI 編撰器＋#OmniTag 打造可檢索知識分身；主堡日誌負責每日心流復盤並回復 🔷法力。',
      },
    ],
    targetTab: 'chronicle',
    targetAction: 'domains_or_note',
  },
  {
    stage: 6,
    actLabel: '第 6 話 · 終章畢業',
    title: '天照大御神・異界符文、Supabase 與工作台',
    speakerCode: 'HERO-15',
    speakerName: '天照大御神 (Amaterasu)',
    domainFaction: '高天原神域 · 日輪陣營 · 費7 攻5 血7',
    frameColor: '#dc2626',
    badgeChar: '輪',
    badgeShape: 'circle',
    artPath: 'art/hero-15-amaterasu.webp',
    comicLine:
      '「八咫鏡照亮全維度！最後認識我們的三大進階引擎：異界符文、Supabase 免費層雲端中樞，與一鍵切換的 JunAiKey 個人工作台。完成本話即領最後兩張壓軸卡，整套基礎牌組大功告成！」',
    subCaption: '信物：八咫鏡 · 圓形放射紋',
    unlockTitle: '終章全解鎖：聖典寶庫（異界符文/124圖鑑）＋ Supabase 雲端 ＋ 工作台',
    practiceGoal: '開啟頂部「Supabase 雲端中樞」或至聖典寶庫插入 1 枚異界符文即畢業！',
    practiceHint: '👉 點右上角【Supabase 雲端中樞】圖示，或到聖典寶庫插入 1 枚異界符文即可領終章大禮包！',
    diffs: [
      {
        pair: '🏛️ OmniCitadel RPG vs. ⚙ JunAiKey 工作台',
        explain: 'RPG 主打四象限出牌破局、星盤與神域激勵；點右上角切換「工作台」專攻高密度靈感煉金、精力效價共振與數據圖表，雙邊即時互通。',
      },
      {
        pair: '本機離線 vs. ☁️ Supabase 免費層 ＋ 🔮 異界符文',
        explain: '離線也能 100% 運作；登入免費 Supabase 即開啟跨裝置同步/Presence/Storage/Edge 週報；插入異界符文串接 Gmail/Calendar/Notion！手勢：向右滑下一頁、向左滑上一頁。',
      },
    ],
    targetTab: 'seals',
    targetAction: 'cloud_or_runes',
  },
];

export function getOnboardingChapter(stage: number): OnboardingComicChapter {
  const clamped = Math.max(1, Math.min(6, Math.floor(stage)));
  return (
    ONBOARDING_COMIC_CHAPTERS.find((c) => c.stage === clamped) ??
    ONBOARDING_COMIC_CHAPTERS[0]!
  );
}

interface OnboardingComicModalProps {
  readonly open: boolean;
  readonly state: RpgAppState;
  readonly initialStage?: number;
  readonly onStartPractice: (chapter: OnboardingComicChapter) => void;
  readonly onAdvanceStage: (nextStage: number) => void;
  readonly onCompleteAll: () => void;
  readonly onResetFreshInit: () => void;
  readonly onToggleSaveComic?: (stage: number) => void;
  readonly onOpenRewardPack?: () => void;
  readonly onShowToast?: (msg: string) => void;
  readonly onClose: () => void;
}

export const OnboardingComicModal: React.FC<OnboardingComicModalProps> = ({
  open,
  state,
  initialStage,
  onStartPractice,
  onAdvanceStage,
  onCompleteAll,
  onResetFreshInit,
  onToggleSaveComic,
  onOpenRewardPack,
  onShowToast,
  onClose,
}) => {
  const unlockedStage = Math.max(1, Math.min(6, state.onboardingStage ?? 1));
  const [viewingStage, setViewingStage] = useState<number>(initialStage ?? unlockedStage);
  const [viewMode, setViewMode] = useState<'guide' | 'fourpanel'>('guide');
  const [downloadingPng, setDownloadingPng] = useState(false);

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

  // 修正方向：向右滑 -> 下一話；向左滑 -> 上一話
  const swipeHandlers = useSwipeNav({
    disabled: !open,
    onSwipeRight: () => setViewingStage((s) => Math.min(6, s + 1)),
    onSwipeLeft: () => setViewingStage((s) => Math.max(1, s - 1)),
  });

  if (!open) return null;

  const chapter = getOnboardingChapter(viewingStage);
  const stripMeta = ONBOARDING_FOUR_PANEL_PAGES[chapter.stage];
  const savedStages = state.savedOnboardingComics ?? [];
  const isComicSaved = savedStages.includes(chapter.stage);
  const gift = ONBOARDING_CHAPTER_FIXED_CARDS.find((g) => g.stage === chapter.stage);
  const isCleared = state.onboardingCompleted || viewingStage < unlockedStage;
  const hasExistingData = state.xp > 0 || state.quests.length > 0 || state.chronicles.length > 0;

  const shapeRadius =
    chapter.badgeShape === 'circle'
      ? 'rounded-full'
      : chapter.badgeShape === 'arch'
        ? 'rounded-t-lg rounded-b-[2px]'
        : chapter.badgeShape === 'diamond'
          ? 'rounded-[3px] rotate-45'
          : 'rounded-[2px]';

  const handleDownloadComic = async () => {
    if (downloadingPng) return;
    setDownloadingPng(true);
    try {
      await exportOnboardingComicPagePng(stripMeta);
      onShowToast?.(`📥 已下載一頁式四格漫畫：${stripMeta.pageTitle} (.png)`);
    } catch {
      onShowToast?.('⚠️ 漫畫圖片匯出失敗，請稍後再試');
    } finally {
      setDownloadingPng(false);
    }
  };

  const handleManualNext = () => {
    if (chapter.stage < 6) {
      const next = chapter.stage + 1;
      onAdvanceStage(next);
      setViewingStage(next);
    } else {
      onAdvanceStage(6);
      if (onOpenRewardPack) {
        onClose();
        onOpenRewardPack();
      } else {
        onClose();
      }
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
      {/* 新藝術雙金框漫畫捲軸卡片（#F5ECD7 象牙底 ＋ 古金外框，向右滑下一話／向左滑上一話） */}
      <div
        {...swipeHandlers}
        className="w-full max-w-[780px] max-h-[92svh] flex flex-col rounded-[24px] p-[6px] shadow-2xl overflow-hidden"
        style={{
          background: `linear-gradient(155deg, ${chapter.frameColor}, #f5ecd7 55%, ${chapter.frameColor})`,
        }}
      >
        <div className="flex-1 flex flex-col rounded-[19px] border-2 border-[#c9a14a] bg-[#f7f0dc] text-[#2a241c] overflow-hidden">
          {/* 頂部漫畫標題列 ＋ 乾淨初始化／跳過按鈕 ＋ 6 話進度條 */}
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
                    className="text-[10px] citadel-sans font-bold tracking-[1.8px]"
                    style={{ color: chapter.frameColor }}
                  >
                    {chapter.actLabel} · {chapter.speakerCode}
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-[#2a241c] leading-snug break-words">
                    {chapter.title}
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onResetFreshInit();
                    setViewingStage(1);
                  }}
                  title="清空舊存檔，恢復 0 XP 乾淨開局並從第 1 話開始拿固定基本牌"
                  className="px-2 py-1 rounded-lg border border-rose-700/40 bg-rose-50 hover:bg-rose-100 text-[10px] citadel-sans font-bold text-rose-900 cursor-pointer"
                >
                  🔄 歸零重學
                </button>
                {!state.onboardingCompleted && (
                  <button
                    type="button"
                    onClick={() => {
                      onCompleteAll();
                      onClose();
                    }}
                    className="px-2 py-1 rounded-lg border border-[#8f6b28]/50 bg-[#fffdf7] hover:bg-[#ebd49a]/40 text-[10px] citadel-sans font-bold text-[#6e521b] cursor-pointer"
                  >
                    全解鎖領牌
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="關閉漫畫導覽"
                  className="w-7 h-7 rounded-full border border-[#8f6b28]/50 bg-[#fffdf7] hover:bg-[#ebd49a]/40 text-xs font-bold text-[#2a241c] cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* 6 話逐步開放時間軸（含已儲存漫畫 ★ 標記） */}
            <div className="grid grid-cols-6 gap-1">
              {ONBOARDING_COMIC_CHAPTERS.map((c) => {
                const active = c.stage === viewingStage;
                const unlocked = state.onboardingCompleted || c.stage <= unlockedStage;
                const saved = savedStages.includes(c.stage);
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
                    <span>
                      {unlocked ? (state.onboardingCompleted || c.stage < unlockedStage ? '✓' : '★') : '🔒'}
                    </span>
                    <span>話{c.stage}</span>
                    {saved && <span title="已儲存至漫畫典藏庫">💾</span>}
                  </button>
                );
              })}
            </div>

            {/* 雙視角切換：精靈導覽卡 ／ 一頁式四格漫畫（可下載 PNG＆儲存收藏） */}
            <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
              <div className="inline-flex rounded-xl border border-[#c9a14a]/60 bg-[#fffdf7] p-0.5 text-[10.5px] citadel-sans font-bold">
                <button
                  type="button"
                  onClick={() => setViewMode('guide')}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    viewMode === 'guide'
                      ? 'bg-[#2a241c] text-[#ebd49a]'
                      : 'text-[#6e604b] hover:text-[#2a241c]'
                  }`}
                >
                  🃏 精靈導覽 & 差異一圖懂
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('fourpanel')}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    viewMode === 'fourpanel'
                      ? 'bg-[#006f85] text-white'
                      : 'text-[#006f85] hover:bg-[#ecfeff]'
                  }`}
                >
                  📖 一頁式 4 格漫畫（下載／儲存）
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleDownloadComic}
                  disabled={downloadingPng}
                  className="px-2 py-1 rounded-lg border border-[#8f6b28]/60 bg-[#fffdf7] hover:bg-[#f3e8cf] text-[10px] citadel-sans font-bold text-[#2a241c] cursor-pointer disabled:opacity-50"
                >
                  📥 {downloadingPng ? '匯出中…' : '下載漫畫 PNG'}
                </button>
                {onToggleSaveComic && (
                  <button
                    type="button"
                    onClick={() => onToggleSaveComic(chapter.stage)}
                    className={`px-2 py-1 rounded-lg border text-[10px] citadel-sans font-bold cursor-pointer transition ${
                      isComicSaved
                        ? 'bg-emerald-700 text-white border-emerald-800'
                        : 'bg-[#fffdf7] text-[#8f6b28] border-[#c9a14a] hover:bg-[#f5ecd4]'
                    }`}
                  >
                    {isComicSaved ? `★ 已儲存 (${savedStages.length}/6)` : '💾 儲存漫畫'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 漫畫主內容區 */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
            {/* 若偵測到舊資料且正在第 1 話，貼心提醒可一鍵乾淨歸零初始化 */}
            {chapter.stage === 1 && !state.onboardingCompleted && hasExistingData && (
              <div className="rounded-xl border border-amber-500/60 bg-amber-50 px-3 py-2 flex items-center justify-between gap-2 text-[10.5px] citadel-sans text-amber-950">
                <span>💡 偵測到先前體驗紀錄。想從 0 XP 乾淨開局逐步拿滿整套起手牌嗎？</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetFreshInit();
                    setViewingStage(1);
                  }}
                  className="px-2 py-1 rounded-lg bg-amber-700 text-white font-bold shrink-0 cursor-pointer"
                >
                  立即歸零初始化
                </button>
              </div>
            )}

            {viewMode === 'fourpanel' ? (
              /* ========== 一頁式 4 格《維度信使》漫畫頁（萬能精靈嚮導解說） ========== */
              <div className="space-y-3">
                <div className="rounded-xl border border-[#00829c]/50 bg-[#ecfeff] px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={OMNI_SPRITE_GUIDE_ART}
                      alt="萬能精靈嚮導"
                      className="w-8 h-8 rounded-full border-2 border-[#00a8c6] object-cover shrink-0"
                    />
                    <div className="text-[11px] citadel-sans text-[#0f3d4c] leading-snug">
                      <strong className="text-[#006f85]">✨ 萬能精靈解說：</strong>
                      {stripMeta.gennieSummary}
                    </div>
                  </div>
                  <span className="text-[10px] citadel-sans font-bold px-2 py-0.5 rounded-full bg-white border border-[#00829c]/40 text-[#006f85] shrink-0">
                    主演：{stripMeta.featuredCast}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {stripMeta.panels.map((panel) => {
                    const artUrl = getCatalogCardArtworkUrl(panel.cardCode);
                    const panelFaction = COMIC_CARD_FACTION_MAP[panel.cardCode] ?? '光輝陣營';
                    const primaryFaction = getPrimaryFactionFrame(panelFaction);
                    const posClass =
                      panel.focusCrop === 'top'
                        ? 'object-top'
                        : panel.focusCrop === 'bottom'
                          ? 'object-bottom'
                          : 'object-center';
                    return (
                      <article
                        key={panel.panelNumber}
                        style={{ borderColor: primaryFaction.color }}
                        className="no-break-inside rounded-2xl border-2 bg-[#1e1914] overflow-hidden shadow-lg flex flex-col"
                      >
                        {/* 上方純插畫區：不壓字、不遮擋角色臉部 */}
                        <div className="relative h-[196px] sm:h-[214px] w-full overflow-hidden shrink-0">
                          <img
                            src={artUrl}
                            alt={panel.cardLabel}
                            className={`w-full h-full object-cover ${posClass}`}
                          />
                          <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-transparent to-black/80 pointer-events-none" />
                          <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded-full bg-[#c9a14a] text-[#1a1510] text-[10px] citadel-sans font-extrabold shadow">
                              0{panel.panelNumber} · {panel.sceneTitle}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-[#00a8c6]/95 text-white text-[10px] citadel-sans font-extrabold shadow">
                              {panel.sfx}
                            </span>
                          </div>
                          <div className="absolute bottom-1.5 left-2 right-2 flex items-center gap-1.5 text-[9.5px] citadel-sans font-bold text-[#f8f0dc]/95 drop-shadow">
                            <FactionFrameBadge faction={panelFaction} compact />
                            <span className="leading-snug break-words">{panel.cardLabel}</span>
                          </div>
                        </div>

                        {/* 中段對白區：完整顯示不截斷、不重疊圖片 */}
                        <div className="flex-1 bg-[#1e1914] px-2.5 pt-4 pb-2.5 flex flex-col">
                          <div
                            className={`relative flex-1 rounded-xl border-2 px-2.5 pt-3.5 pb-2 shadow-lg ${
                              panel.speakerRole === 'gennie'
                                ? 'bg-[#ecfeff] border-[#008ca5]'
                                : 'bg-[#fffdf6] border-[#c9a14a]'
                            }`}
                          >
                            <span
                              className={`absolute -top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[9.5px] citadel-sans font-bold text-white shadow ${
                                panel.speakerRole === 'gennie' ? 'bg-[#006f85]' : 'bg-[#2a241c]'
                              }`}
                            >
                              {panel.speakerRole === 'gennie'
                                ? `✨ ${panel.speaker}（嚮導）`
                                : `✦ ${panel.speaker}`}
                            </span>
                            <p className="text-[11px] citadel-sans font-semibold text-[#241e17] leading-relaxed break-words">
                              {panel.dialogue}
                            </p>
                          </div>
                        </div>

                        {/* 底部旁白條 */}
                        <div className="bg-[#282119] text-[#ebd49a] px-3 py-1.5 text-[10px] citadel-sans font-bold border-t border-[#c9a14a]/40 leading-snug break-words">
                          ▸ {panel.caption}
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* 本章速查重點 ＋ 下載／儲存／行動列 */}
                <div className="rounded-xl border border-[#c9a14a] bg-[#fffdf7] p-2.5 space-y-1.5">
                  <div className="text-[11px] font-bold text-[#006f85] citadel-sans">
                    ✨ 萬能精靈・第 {chapter.stage} 話參數速查表
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[10.5px] citadel-sans text-[#2a241c]">
                    {stripMeta.cheatSheet.map((line) => (
                      <div key={line} className="flex items-start gap-1">
                        <span className="text-[#c9a14a] font-bold">✦</span>
                        <span>{line}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStartPractice(chapter)}
                    className="flex-1 min-w-[168px] py-2.5 px-3 rounded-xl border-2 border-[#006f85] bg-gradient-to-r from-[#00a8c6] to-[#006f85] text-white text-xs font-bold shadow cursor-pointer hover:brightness-105"
                  >
                    👆 帶我親手實操第 {chapter.stage} 話 →
                  </button>
                  <button
                    type="button"
                    onClick={handleManualNext}
                    className="py-2.5 px-3 rounded-xl border border-[#8f6b28] bg-gradient-to-r from-[#ebd49a] to-[#c9a14a] text-[#2a241c] text-xs citadel-sans font-bold cursor-pointer hover:brightness-95"
                  >
                    {chapter.stage < 6
                      ? '✓ 我懂了・領卡下話'
                      : state.onboardingBonusPackClaimed
                        ? '🎁 重溫畢業 3 連抽卡面'
                        : '🎁 畢業免費抽 3 張實圖卡！'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid sm:grid-cols-12 gap-3.5 items-start">
                {/* 官方新藝術英雄漫畫卡面（支援長按 0.4 秒放大 63×88 全息賞析） */}
                <div className="sm:col-span-5 flex flex-col items-center">
                  <LongPressZoomCard
                    card={{
                      code: chapter.speakerCode,
                      name: chapter.speakerName,
                      subtitle: `${chapter.actLabel} · ${chapter.subCaption}`,
                      rarity: 'HERO',
                      faction: chapter.domainFaction,
                      artUrl: chapter.artPath,
                      accentColor: chapter.frameColor,
                      effectTitle: chapter.unlockTitle,
                      effectDesc: chapter.comicLine,
                      realityPower: chapter.practiceGoal,
                    }}
                  >
                    <div
                      className="w-[188px] sm:w-full max-w-[232px] rounded-[16px] p-1 shadow-lg border-2 bg-[#f7f0dc] cursor-pointer"
                      style={{ borderColor: chapter.frameColor }}
                    >
                      <img
                        src={chapter.artPath}
                        alt={`${chapter.speakerCode} ${chapter.speakerName}`}
                        className="w-full h-auto rounded-[12px] object-cover block"
                        loading="eager"
                      />
                    </div>
                  </LongPressZoomCard>
                  <div className="mt-1.5 text-center">
                    <div className="text-xs font-bold text-[#2a241c]">{chapter.speakerName}</div>
                    <div className="text-[10px] citadel-sans text-[#6e604b]">
                      {chapter.domainFaction} · 🔍長按放大
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewMode('fourpanel')}
                    className="mt-2 w-full max-w-[232px] py-1.5 px-2.5 rounded-xl border border-[#00829c]/60 bg-[#ecfeff] hover:bg-[#cffafe] text-[#006f85] text-[10.5px] citadel-sans font-bold cursor-pointer"
                  >
                    📖 展開本章 4 格漫畫頁（可下載 PNG）
                  </button>
                </div>

                {/* 漫畫對白 ＋ 差異一圖懂 ＋ 本話固定贈卡 ＋ 實操引導按鈕 */}
                <div className="sm:col-span-7 space-y-2.5">
                  {/* 1. 漫畫風格對話框 */}
                  <div className="relative rounded-2xl border-2 border-[#2a241c] bg-[#fffdf8] p-3 shadow-[3px_3px_0_rgba(42,36,28,0.16)]">
                    <div
                      className="inline-block text-[9.5px] citadel-sans font-bold px-2 py-0.5 rounded-full mb-1 border"
                      style={{
                        color: chapter.frameColor,
                        borderColor: `${chapter.frameColor}66`,
                        backgroundColor: `${chapter.frameColor}12`,
                      }}
                    >
                      💬 {chapter.speakerCode} · {chapter.subCaption}
                    </div>
                    <p className="text-[12.5px] leading-relaxed font-medium text-[#2a241c]">
                      {chapter.comicLine}
                    </p>
                  </div>

                  {/* 2. 🔍 差異一圖懂（教到全功能都會、且懂差異為何！） */}
                  <div className="rounded-xl border border-[#c9a14a] bg-[#fffdf7] p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#8f6b28]">
                        🔍 本話核心差異一圖懂（為何這樣設計）
                      </span>
                      <span
                        className={`text-[9.5px] citadel-sans font-bold px-1.5 py-0.5 rounded-full ${
                          isCleared
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-400'
                            : 'bg-amber-100 text-amber-900 border border-amber-400'
                        }`}
                      >
                        {isCleared ? '已學會' : `第 ${chapter.stage}/6 話`}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {chapter.diffs.map((d) => (
                        <div
                          key={d.pair}
                          className="rounded-lg bg-[#f6f0e2]/85 border border-[#c9a14a]/35 px-2.5 py-1.5 text-[11px] citadel-sans leading-snug"
                        >
                          <div className="font-bold text-[#2a241c]">{d.pair}</div>
                          <div className="text-[#5e4d33] mt-0.5">{d.explain}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 3. 🎁 本話固定贈送基本卡牌（6 話完畢即湊齊完整一套牌＋免費 3 連抽！） */}
                  {gift && (
                    <div className="rounded-xl border border-[#00829c]/50 bg-[#ecfeff]/80 px-2.5 py-2 text-[11px] citadel-sans space-y-0.5">
                      <div className="font-bold text-[#006f85]">
                        🎁 學會本話即獲固定起手卡片（全 6 話畢業加贈免費 3 連抽實圖卡包！）：
                      </div>
                      <div className="text-[#0f3d4c] font-semibold">{gift.giftSummary}</div>
                    </div>
                  )}

                  {/* 4. 實操行動按鈕列 */}
                  <div className="space-y-1.5 pt-0.5">
                    <div className="text-[10.5px] citadel-sans font-bold text-[#8f6b28]">
                      👆 本話實操目標：{chapter.practiceGoal}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onStartPractice(chapter)}
                        className="flex-1 min-w-[168px] py-2.5 px-3 rounded-xl border-2 border-[#006f85] bg-gradient-to-r from-[#00a8c6] to-[#006f85] text-white text-xs font-bold shadow cursor-pointer hover:brightness-105"
                      >
                        👆 帶我親手實操第 {chapter.stage} 話 →
                      </button>
                      <button
                        type="button"
                        onClick={handleManualNext}
                        className="py-2.5 px-3 rounded-xl border border-[#8f6b28] bg-gradient-to-r from-[#ebd49a] to-[#c9a14a] text-[#2a241c] text-xs citadel-sans font-bold cursor-pointer hover:brightness-95"
                      >
                        {chapter.stage < 6
                          ? '✓ 我懂了・領卡下話'
                          : state.onboardingBonusPackClaimed
                            ? '🎁 重溫畢業 3 連抽'
                            : '🎁 畢業免費 3 連抽！'}
                      </button>
                    </div>
                    {state.onboardingCompleted && onOpenRewardPack && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenRewardPack();
                        }}
                        className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-[#d4af37] via-[#00a8c6] to-[#9333ea] text-white text-xs citadel-sans font-extrabold shadow cursor-pointer hover:brightness-110"
                      >
                        {state.onboardingBonusPackClaimed
                          ? '🎴 再次開啟我的畢業 3 連抽實圖卡面'
                          : '🎁 立即領取畢業大禮：免費 3 連抽實圖卡包！'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
