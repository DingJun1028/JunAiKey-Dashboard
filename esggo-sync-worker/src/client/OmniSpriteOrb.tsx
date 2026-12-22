import { useState } from 'react';
import type { SpriteBriefing } from './omniSprite';

interface OmniSpriteOrbProps {
  readonly briefing: SpriteBriefing;
  readonly isLocked: boolean;
  readonly onAutoOrganize: () => Promise<void>;
  readonly onAskAI?: (prompt: string) => Promise<string>;
}

export function OmniSpriteOrb({
  briefing,
  isLocked,
  onAutoOrganize,
  onAskAI,
}: OmniSpriteOrbProps) {
  const [busy, setBusy] = useState(false);
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [aiInput, setAiInput] = useState('');

  const handleRun = async () => {
    if (busy || isLocked) return;
    setBusy(true);
    try {
      await onAutoOrganize();
    } finally {
      setBusy(false);
    }
  };

  const handleAsk = async () => {
    if (!onAskAI || !aiInput.trim() || busy) return;
    setBusy(true);
    try {
      const reply = await onAskAI(aiInput.trim());
      setAiReply(reply);
      setAiInput('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside className="p-3.5 rounded-2xl bg-gradient-to-r from-[#003262]/90 via-[#002244]/90 to-[#0ABAB5]/20 backdrop-blur-xl border border-[#D4AF37]/40 shadow-xl flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="h-9 w-9 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/60 flex items-center justify-center text-lg shrink-0">
            ✨
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#D4AF37]">萬能精靈 · OmniSprite</span>
              <span className="px-1.5 py-0.5 rounded-full bg-white/10 text-[10px] text-cyan-200">
                {briefing.suggestedAction.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-slate-100 mt-0.5">{briefing.greeting}</p>
            <p className="text-[11px] text-slate-400 truncate">{briefing.focusTip}</p>
          </div>
        </div>

        <button
          onClick={() => void handleRun()}
          disabled={busy || isLocked}
          className="px-3.5 py-1.5 rounded-xl bg-[#D4AF37] hover:bg-[#c49f2e] text-slate-950 text-xs font-semibold transition shrink-0 disabled:opacity-40"
        >
          {busy ? '打點中…' : '一鍵打點一切'}
        </button>
      </div>

      {/* AI 對話列 */}
      {onAskAI && (
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void handleAsk(); }}
              placeholder="問問精靈…"
              className="flex-1 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#D4AF37]/60"
              disabled={busy}
            />
            <button
              onClick={() => void handleAsk()}
              disabled={busy || !aiInput.trim()}
              className="px-3 py-1.5 rounded-lg bg-[#0ABAB5]/80 hover:bg-[#0ABAB5] text-slate-950 text-xs font-semibold disabled:opacity-40"
            >
              送出
            </button>
          </div>
          {aiReply && (
            <p className="text-[11px] text-cyan-200 bg-white/5 rounded-lg px-3 py-2">
              {aiReply}
            </p>
          )}
        </div>
      )}
    </aside>
  );
}