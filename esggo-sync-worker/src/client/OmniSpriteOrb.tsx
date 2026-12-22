import { useState } from 'react';
import type { SpriteBriefing } from './omniSprite';

interface OmniSpriteOrbProps {
  readonly briefing: SpriteBriefing;
  readonly isLocked: boolean;
  readonly onAutoOrganize: () => Promise<void>;
  readonly onAskAI: (prompt: string) => Promise<string>;
}

export function OmniSpriteOrb({
  briefing,
  isLocked,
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

  const handleAsk = async () => {
    const q = prompt.trim();
    if (!q || thinking) return;
    setThinking(true);
    setAiReply(null);
    try {
      const reply = await onAskAI(q);
      setAiReply(reply);
      setPrompt('');
    } finally {
      setThinking(false);
    }
  };

  return (
    <aside className="p-3.5 rounded-2xl bg-gradient-to-r from-[#003262]/90 via-[#002244]/90 to-[#0ABAB5]/20 backdrop-blur-xl border border-[#D4AF37]/40 shadow-xl space-y-3">
      {/* 上半部：精靈即時簡報與一鍵打點 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="h-9 w-9 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/60 flex items-center justify-center text-lg shrink-0">
            ✨
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#D4AF37]">
                萬能精靈 · OmniSprite
              </span>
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

      {/* 下半部：Cloudflare Workers AI 對話輸入列 */}
      <div className="flex gap-2">
        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void handleAsk()}
          placeholder="問問精靈：例如「我現在有點累，該先做哪件事？」"
          className="flex-1 px-3 py-1.5 rounded-lg bg-black/30 border border-white/15 text-xs text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0ABAB5]"
        />
        <button
          onClick={() => void handleAsk()}
          disabled={thinking || !prompt.trim()}
          className="px-3 py-1.5 rounded-lg bg-[#0ABAB5]/80 hover:bg-[#0ABAB5] text-slate-950 text-xs font-semibold transition shrink-0 disabled:opacity-40"
        >
          {thinking ? '思考中…' : '詢問 AI'}
        </button>
      </div>

      {/* AI 回覆泡泡 */}
      {aiReply && (
        <div className="px-3 py-2 rounded-lg bg-black/30 border border-[#0ABAB5]/30 text-xs text-cyan-100 leading-relaxed">
          <span className="text-[#0ABAB5] font-medium mr-1.5">AI 建議：</span>
          {aiReply}
        </div>
      )}
    </aside>
  );
}