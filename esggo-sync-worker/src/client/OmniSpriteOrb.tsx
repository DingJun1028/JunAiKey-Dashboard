import { useState } from 'react';
import type { SpriteBriefing } from './omniSprite';

interface OmniSpriteOrbProps {
  readonly briefing: SpriteBriefing;
  readonly isLocked: boolean;
  readonly locale?: 'zh-TW' | 'en';
  readonly onAutoOrganize: () => Promise<void>;
  readonly onAskAI: (prompt: string) => Promise<string>;
}

const QUICK_PROMPTS = [
  { key: 'strategy', glyph: '🎯', zh: '最佳策略', en: 'Strategy', query: '最佳策略' },
  { key: 'next', glyph: '🧭', zh: '下一步', en: 'Next', query: '提示下一步' },
  { key: 'settlement', glyph: '📊', zh: '戰況結算', en: 'Summary', query: '戰況結算' },
  { key: 'card', glyph: '🃏', zh: '卡牌解析', en: 'Cards', query: '卡牌解析' },
] as const;

export function OmniGennieOrb({
  briefing,
  isLocked,
  locale = 'zh-TW',
  onAutoOrganize,
  onAskAI,
}: OmniSpriteOrbProps) {
  const [busy, setBusy] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [thinking, setThinking] = useState(false);
  const [aiReply, setAiReply] = useState<string | null>(null);

  const handleRun = async () => {
    if (busy || isLocked) return;
    setBusy(true);
    try {
      await onAutoOrganize();
    } finally {
      setBusy(false);
    }
  };

  const askQuery = async (text: string) => {
    const q = text.trim();
    if (!q || thinking) return;
    setThinking(true);
    setAiReply(null);
    try {
      const reply = await onAskAI(q);
      setAiReply(reply);
      if (text === prompt) setPrompt('');
    } finally {
      setThinking(false);
    }
  };

  return (
    <aside className="p-4 rounded-2xl bg-gradient-to-br from-[#0c1d33]/95 via-[#0f172a]/95 to-[#0b2b34]/90 backdrop-blur-xl border border-[#d4af37]/35 shadow-xl space-y-3">
      {/* 標題與一鍵打點 */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#d4af37]/30 to-[#0abab5]/20 border border-[#d4af37]/60 flex items-center justify-center text-base shrink-0">
            ✨
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-[#ebd49a] tracking-wide">
                {locale === 'en' ? 'OmniGennie Strategist' : '萬能精靈 · 360° 智慧幕僚'}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-[9.5px] font-semibold text-cyan-200 uppercase">
                {briefing.suggestedAction}
              </span>
            </div>
            <p className="text-xs text-slate-100 mt-1 leading-relaxed">{briefing.greeting}</p>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{briefing.focusTip}</p>
          </div>
        </div>
      </div>

      {/* 四大戰術快捷膠囊 + 一鍵打點 */}
      <div className="grid grid-cols-2 gap-1.5">
        {QUICK_PROMPTS.map((item) => (
          <button
            key={item.key}
            type="button"
            disabled={thinking}
            onClick={() => void askQuery(item.query)}
            className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/12 border border-white/10 hover:border-[#d4af37]/50 text-[11px] text-slate-200 font-medium transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <span>{item.glyph}</span>
            <span>{locale === 'en' ? item.en : item.zh}</span>
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => void handleRun()}
        disabled={busy || isLocked}
        className="w-full py-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#b58c22] hover:brightness-110 text-slate-950 text-xs font-bold transition shadow-sm cursor-pointer disabled:opacity-40"
      >
        {busy
          ? locale === 'en'
            ? 'Organizing & Verifying…'
            : '精靈巡檢與校驗中…'
          : locale === 'en'
            ? '✨ Auto-Organize & Verify Merkle'
            : '✨ 一鍵全盤打點＆校驗 Merkle'}
      </button>

      {/* AI 對話輸入列 */}
      <div className="flex gap-1.5">
        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void askQuery(prompt)}
          placeholder={
            locale === 'en'
              ? 'Ask OmniGennie anything or "analyze Athena"...'
              : '問精靈：策略、排程，或「解析 雅典娜」…'
          }
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-black/35 border border-white/15 text-xs text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0abab5]"
        />
        <button
          type="button"
          onClick={() => void askQuery(prompt)}
          disabled={thinking || !prompt.trim()}
          className="px-3 py-2 rounded-xl bg-[#0abab5] hover:bg-[#19d1cb] text-slate-950 text-xs font-bold transition shrink-0 cursor-pointer disabled:opacity-40"
        >
          {thinking ? '…' : locale === 'en' ? 'Ask' : '提問'}
        </button>
      </div>

      {/* AI 回覆泡泡 */}
      {aiReply && (
        <div className="px-3 py-2.5 rounded-xl bg-black/40 border border-[#0abab5]/35 text-xs text-cyan-50 leading-relaxed space-y-1">
          <div className="flex items-center justify-between text-[10px] text-[#0abab5] font-bold">
            <span>✦ {locale === 'en' ? 'OmniGennie Tactical Advice' : '萬能精靈全盤回覆'}</span>
            <button
              type="button"
              onClick={() => setAiReply(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="關閉回覆"
            >
              ✕
            </button>
          </div>
          <p className="whitespace-pre-line">{aiReply}</p>
        </div>
      )}
    </aside>
  );
}

/** @deprecated Use OmniGennieOrb */
export const OmniSpriteOrb = OmniGennieOrb;