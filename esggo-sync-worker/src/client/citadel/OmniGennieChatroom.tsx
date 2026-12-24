import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CitadelLocale } from '../citadelI18n';
import { computeOmniGennieDiagnosis } from '../omniGennieBrain';
import { markPerfEnd, markPerfStart } from '../perfTelemetry';
import { runJunAiKeySlashCommand } from './junaikeySlashClient';
import {
  API_BASE,
  askGennieCloudOrLocal,
  computeGennieEvolution,
  evaluateGennieCompanion,
  resolveWorldview,
  type RpgAppState,
} from '../rpgStore';
import { OmniIconButton } from './OmniIcons';

export interface ChatMessageItem {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly text: string;
  readonly timestamp: string;
  readonly source?: 'workers-ai' | 'local-gennie';
  readonly streaming?: boolean;
}

interface OmniGennieChatroomProps {
  readonly state: RpgAppState;
  readonly locale: CitadelLocale;
  readonly onGennieAsked: () => void;
  readonly onCreateQuestFromReply: (title: string, description: string) => void;
  readonly onSaveReplyToNote: (title: string, content: string) => void;
  readonly onRecordRealization: (text: string) => void;
  readonly onShowToast: (msg: string) => void;
  readonly onOpenCommandDeck?: () => void;
  readonly pendingPrompt?: { readonly id: number; readonly prompt: string } | null;
  readonly onConsumePendingPrompt?: () => void;
}

const CHAT_STORAGE_KEY = 'omnigennie_chat_v1';
const MAX_CHAT_MESSAGES = 40;

function formatTimeHHMM(d = new Date()): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function buildRagContextSlice(prompt: string, state: RpgAppState): string {
  const tokens = prompt
    .toLowerCase()
    .split(/[\s,，。！？、]+/)
    .filter((t) => t.length >= 2);
  const activeQuests = state.quests.filter((q) => q.status === 'active');
  const scoredQuests = activeQuests
    .map((q) => {
      const hay = `${q.title} ${q.description ?? ''}`.toLowerCase();
      const score = tokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 2 : 0), q.slotRow !== 'back' ? 1 : 0);
      return { q, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ q }) => `- [${q.slotRow === 'back' ? '後排' : '前排'}] ${q.title}`);

  const recentNotes = (state.omniNotes ?? [])
    .slice(0, 3)
    .map((n) => `- ${n.title}: ${(n.summary || n.rawText || '').slice(0, 60)}`);

  const parts: string[] = [];
  if (scoredQuests.length > 0) parts.push(`待辦任務:\n${scoredQuests.join('\n')}`);
  if (recentNotes.length > 0) parts.push(`近期智庫:\n${recentNotes.join('\n')}`);
  return parts.join('\n');
}

function extractProposalLine(text: string): string | null {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  for (const line of lines) {
    const m = line.match(/^(?:1\.|[-*]\s*\[?\s?\]?|建議(?:優先)?[:：])\s*(.+)$/);
    if (m && m[1] && m[1].length >= 4) {
      return m[1].replace(/[*`]/g, '').slice(0, 44);
    }
  }
  return null;
}

function loadChatHistory(): ChatMessageItem[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is ChatMessageItem =>
          Boolean(m) &&
          typeof m === 'object' &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string'
      )
      .slice(-MAX_CHAT_MESSAGES)
      .map((m) => ({ ...m, streaming: false }));
  } catch {
    return [];
  }
}

function saveChatHistory(messages: readonly ChatMessageItem[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const clean = messages.filter((m) => !m.streaming).slice(-MAX_CHAT_MESSAGES);
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
}

export const OmniGennieChatroom = memo(function OmniGennieChatroom({
  state,
  locale,
  onGennieAsked,
  onCreateQuestFromReply,
  onSaveReplyToNote,
  onRecordRealization,
  onShowToast,
  onOpenCommandDeck,
  pendingPrompt,
  onConsumePendingPrompt,
}: OmniGennieChatroomProps) {
  const wv = resolveWorldview(state);
  const gennieEvo = computeGennieEvolution(state.gennieXp);
  const briefing = evaluateGennieCompanion(state);
  const diag = useMemo(() => computeOmniGennieDiagnosis(state), [state]);

  const [messages, setMessages] = useState<ChatMessageItem[]>(() => loadChatHistory());
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [includeHistory, setIncludeHistory] = useState(true);
  const [aiStatus, setAiStatus] = useState<'checking' | 'online' | 'fallback'>('checking');

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const checkAiHealth = useCallback(async () => {
    setAiStatus('checking');
    try {
      const res = await fetch(`${API_BASE}/api/gennie/health`, { method: 'GET' });
      if (res.ok) {
        const json = (await res.json()) as { ok?: boolean; aiAvailable?: boolean; aiBound?: boolean };
        if (json.ok && (json.aiAvailable ?? json.aiBound) === true) {
          setAiStatus('online');
          return;
        }
      }
      setAiStatus('fallback');
    } catch {
      setAiStatus('fallback');
    }
  }, []);

  useEffect(() => {
    void checkAiHealth();
  }, [checkAiHealth]);

  useEffect(() => {
    saveChatHistory(messages);
  }, [messages]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || thinking) return;

      const userMsg: ChatMessageItem = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
        timestamp: formatTimeHHMM(),
      };
      const assistantId = `a-${Date.now() + 1}`;
      const placeholderMsg: ChatMessageItem = {
        id: assistantId,
        role: 'assistant',
        text: '',
        timestamp: formatTimeHHMM(),
        source: aiStatus === 'online' ? 'workers-ai' : 'local-gennie',
        streaming: true,
      };

      const prevHistory = messages.filter((m) => !m.streaming).slice(-4);
      setMessages((prev) => [...prev, userMsg, placeholderMsg].slice(-MAX_CHAT_MESSAGES));
      if (rawText === input) setInput('');
      setThinking(true);

      const isQuickCmd = /^(最佳策略|提示下一步|戰況結算|卡牌解析|解析\s)/i.test(trimmed);
      const ragSlice = isQuickCmd ? '' : buildRagContextSlice(trimmed, state);
      let finalPrompt = trimmed;
      if (!isQuickCmd) {
        const blocks: string[] = [];
        if (ragSlice) blocks.push(`[實時玩家脈絡 RAG]\n${ragSlice}`);
        if (includeHistory && prevHistory.length > 0) {
          const historyBlock = prevHistory
            .map((m) => `${m.role === 'user' ? '玩家' : '萬能精靈'}: ${m.text.slice(0, 240)}`)
            .join('\n');
          blocks.push(`[近期對話紀錄]\n${historyBlock}`);
        }
        if (blocks.length > 0) {
          finalPrompt = `${blocks.join('\n\n')}\n\n[本次提問]\n${trimmed}`.slice(0, 3400);
        }
      }

      markPerfStart('gennie_think');
      try {
        if (/^\/junaikey\b/i.test(trimmed)) {
          const jk = await runJunAiKeySlashCommand(trimmed, state);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    text: jk.summaryText,
                    source: jk.mode === 'cloud-worker' ? 'workers-ai' : 'local-gennie',
                    streaming: false,
                    timestamp: formatTimeHHMM(),
                  }
                : m
            )
          );
          onGennieAsked();
          return;
        }
        const res = await askGennieCloudOrLocal(finalPrompt, state, (partial) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, text: partial, source: 'workers-ai', streaming: true } : m
            )
          );
        });
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  text: res.reply,
                  source: res.source,
                  streaming: false,
                  timestamp: formatTimeHHMM(),
                }
              : m
          )
        );
        if (res.source === 'workers-ai') setAiStatus('online');
        onGennieAsked();
      } catch {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  text:
                    locale === 'en'
                      ? 'Connection interrupted. Please try again or use local tactical radar.'
                      : '連線暫時中斷，請稍後再試或改用上方戰術雷達。',
                  source: 'local-gennie',
                  streaming: false,
                }
              : m
          )
        );
      } finally {
        markPerfEnd('gennie_think', 6000);
        setThinking(false);
      }
    },
    [thinking, aiStatus, messages, input, includeHistory, state, onGennieAsked, locale]
  );

  const lastConsumedPromptIdRef = useRef<number | null>(null);
  useEffect(() => {
    if (!pendingPrompt || thinking) return;
    if (lastConsumedPromptIdRef.current === pendingPrompt.id) return;
    lastConsumedPromptIdRef.current = pendingPrompt.id;
    onConsumePendingPrompt?.();
    void sendMessage(pendingPrompt.prompt);
  }, [pendingPrompt, thinking, onConsumePendingPrompt, sendMessage]);

  const handleClearChat = () => {
    setMessages([]);
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem(CHAT_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
    onShowToast(locale === 'en' ? 'Chat history cleared' : '已清空萬能精靈對話紀錄');
  };

  const handleExportMarkdown = () => {
    if (messages.length === 0) {
      onShowToast(locale === 'en' ? 'No messages to export' : '目前尚無對話可匯出');
      return;
    }
    const md = [
      `# OmniGennie AI Chatroom Transcript`,
      ``,
      ...messages.map(
        (m) =>
          `### ${m.role === 'user' ? 'JunAiKey' : `OmniGennie (${m.source ?? 'ai'})`} · ${m.timestamp}\n\n${m.text}\n`
      ),
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `omnigennie-chat-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast(locale === 'en' ? 'Transcript exported' : '已匯出對話紀錄 (.md)');
  };

  const quickPrompts = useMemo(
    () => [
      { label: '🔑 /junaikey', query: '/junaikey' },
      { label: locale === 'en' ? '🎯 Best Strategy' : '🎯 最佳策略', query: '最佳策略' },
      { label: locale === 'en' ? '🧭 Next Step' : '🧭 提示下一步', query: '提示下一步' },
      { label: locale === 'en' ? '📊 Battle Report' : '📊 戰況結算', query: '戰況結算' },
      { label: locale === 'en' ? '🃏 Analyze Cards' : '🃏 卡牌解析', query: '卡牌解析' },
      {
        label: locale === 'en' ? '⚡ Prioritize Today' : '⚡ 今日優先序',
        query: '請根據我目前的四象限特急件與精力效價，幫我排定今天最省力的前 3 個執行順序。',
      },
    ],
    [locale]
  );

  const extractShortTitle = (text: string): string => {
    const firstLine =
      text
        .split('\n')
        .map((l) => l.replace(/^[#*\-\d.\s]+/, '').trim())
        .find((l) => l.length >= 4) ?? '萬能精靈建議';
    return firstLine.slice(0, 36);
  };

  return (
    <div className="citadel-fade flex flex-col gap-2">
      {/* 聊天室頂部角色與連線狀態列 */}
      <div className="citadel-hero-plaque !p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="art/genie-00.webp"
              alt="OmniGennie"
              className="w-10 h-10 rounded-full object-cover border-2 border-[var(--accent)] bg-[#e6f7fa] shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-[var(--ink)] truncate flex items-center gap-1.5">
                <span>{locale === 'en' ? 'OmniGennie AI Chatroom' : '萬能精靈 AI 聊天室'}</span>
                <span className="text-[9.5px] citadel-sans px-1.5 py-0.5 rounded-full bg-[rgba(0,168,198,0.12)] text-[var(--accent-dark)] border border-[var(--accent)]/40 shrink-0">
                  Lv.{gennieEvo.level} {gennieEvo.stageGlyph}
                </span>
              </div>
              <div className="text-[10px] citadel-sans text-[var(--ink-muted)] truncate">
                {wv.companionName} · 了解度 {diag.awarenessPct}% · {briefing.modeLabel}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => void checkAiHealth()}
              className={`px-2 py-1 rounded-full text-[9.5px] citadel-sans font-bold border cursor-pointer ${
                aiStatus === 'online'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                  : aiStatus === 'checking'
                    ? 'bg-amber-50 border-amber-400 text-amber-800'
                    : 'bg-slate-100 border-slate-400 text-slate-700'
              }`}
              title="點擊重新探測 Cloudflare Workers AI 連線狀態"
            >
              {aiStatus === 'online'
                ? '● CF AI 在線'
                : aiStatus === 'checking'
                  ? '◌ 探測中'
                  : '○ 本地智腦'}
            </button>
            {onOpenCommandDeck && (
              <button
                type="button"
                onClick={onOpenCommandDeck}
                className="citadel-btn-ghost !py-1 !px-2 !text-[10px]"
                title="切換至三透鏡指揮儀表板"
              >
                🎛 指揮儀
              </button>
            )}
          </div>
        </div>

        {/* 快速戰術提問膠囊 */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
          {quickPrompts.map((qp) => (
            <button
              key={qp.label}
              type="button"
              disabled={thinking}
              onClick={() => void sendMessage(qp.query)}
              className="px-2.5 py-1 rounded-full border border-[var(--gold)] bg-[#fffdf7] hover:border-[var(--accent)] hover:bg-[#e6f7fa] text-[10.5px] citadel-sans font-bold text-[var(--ink)] shrink-0 cursor-pointer transition disabled:opacity-50"
            >
              {qp.label}
            </button>
          ))}
        </div>
      </div>

      {/* 對話訊息串流區 */}
      <div
        className="citadel-panel !p-2.5 space-y-2.5 min-h-[260px] max-h-[46dvh] overflow-y-auto citadel-scroll bg-gradient-to-b from-[#fffdf8]/95 to-[#f6efe0]/90"
        role="log"
        aria-live="polite"
        aria-label="OmniGennie Chat Messages"
      >
        {messages.length === 0 ? (
          <div className="space-y-2.5 py-2">
            <div className="rounded-xl border border-[var(--accent)]/60 bg-[rgba(0,168,198,0.07)] p-3 space-y-1.5">
              <div className="text-[11px] font-bold text-[var(--accent-dark)]">
                ✦ {wv.companionName} · {gennieEvo.stageName}
              </div>
              <p className="text-xs citadel-sans leading-relaxed text-[var(--ink)]">{briefing.greeting}</p>
              <p className="text-[11px] citadel-sans text-[var(--gold-dark)] font-bold">
                💡 {briefing.tip}
              </p>
              {diag.nextSteps[0] && (
                <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)] pt-1 border-t border-[var(--border-line)]">
                  🧭 推薦下一步：{diag.nextSteps[0].glyph} {diag.nextSteps[0].title}
                </div>
              )}
            </div>
            <div className="text-center text-[10.5px] citadel-sans text-[var(--ink-muted)]">
              {locale === 'en'
                ? 'Tap a chip above or type below to chat.'
                : '點擊上方膠囊或於下方輸入開始對話。'}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} gap-1`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3 py-2 text-xs citadel-sans leading-relaxed shadow-sm ${
                    isUser
                      ? 'bg-gradient-to-br from-[#2b2319] to-[#1e1811] text-[#f6f0e2] border border-[#c9a14a]/60 rounded-br-sm'
                      : 'bg-[#fffdf9] text-[var(--ink)] border border-[var(--accent)]/60 rounded-bl-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[9.5px] opacity-75 mb-1">
                    <span className="font-bold">
                      {isUser
                        ? 'JunAiKey'
                        : msg.source === 'workers-ai'
                          ? '✦ OmniGennie · Cloudflare Workers AI'
                          : '✦ OmniGennie · Omniscient Brain'}
                    </span>
                    <span className="tabular-nums">{msg.timestamp}</span>
                  </div>

                  {msg.streaming && !msg.text ? (
                    <div className="flex items-center gap-1.5 py-1 text-[var(--accent-dark)] font-bold">
                      <span className="inline-block w-2 h-2 rounded-full bg-[var(--accent)] animate-ping" />
                      <span>{locale === 'en' ? 'Thinking...' : '萬能精靈思考與演算中…'}</span>
                    </div>
                  ) : (
                    <div className="whitespace-pre-wrap break-words">{msg.text}</div>
                  )}

                  {!isUser && !msg.streaming && msg.text && (() => {
                    const proposal = extractProposalLine(msg.text);
                    return (
                    <div className="flex items-center flex-nowrap gap-1 mt-2 pt-1.5 border-t border-[var(--border-line)]/70 overflow-x-auto no-scrollbar">
                      {proposal && (
                        <button
                          type="button"
                          onClick={() => {
                            onCreateQuestFromReply(proposal, msg.text.slice(0, 400));
                            onShowToast(locale === 'en' ? 'Proposal accepted as quest' : `⚡ 已採納提案：${proposal}`);
                          }}
                          className="px-2 py-0.5 rounded-md border border-[var(--accent-dark)] bg-[var(--accent)]/15 hover:bg-[var(--accent)]/25 text-[10px] font-bold text-[var(--accent-dark)] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          ⚡ 採納提案
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (navigator.clipboard?.writeText) {
                            void navigator.clipboard.writeText(msg.text);
                          }
                          onShowToast(locale === 'en' ? 'Copied reply' : '📋 已複製');
                        }}
                        className="px-2 py-0.5 rounded-md border border-[var(--border-line)] bg-[#fffdf7] hover:border-[var(--accent)] text-[10px] font-bold text-[var(--ink-muted)] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        📋 複製
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onCreateQuestFromReply(extractShortTitle(msg.text), msg.text.slice(0, 400))
                        }
                        className="px-2 py-0.5 rounded-md border border-[var(--gold)] bg-[#fffdf7] hover:bg-[#f6edda] text-[10px] font-bold text-[var(--gold-dark)] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        📜 轉任務
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveReplyToNote(extractShortTitle(msg.text), msg.text)}
                        className="px-2 py-0.5 rounded-md border border-[var(--accent)]/60 bg-[#e6f7fa] hover:brightness-95 text-[10px] font-bold text-[var(--accent-dark)] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        🧠 存智庫
                      </button>
                      <button
                        type="button"
                        onClick={() => onRecordRealization(extractShortTitle(msg.text))}
                        className="px-2 py-0.5 rounded-md border border-emerald-500/60 bg-emerald-50 hover:brightness-95 text-[10px] font-bold text-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        ✧ 銘刻
                      </button>
                    </div>
                    );
                  })()}
                </div>
              </div>
            );
          })
        )}
        <div ref={scrollEndRef} />
      </div>

      {/* 底部聊天輸入器與控制列 */}
      <div className="citadel-panel !p-2 space-y-1.5">
        <div className="flex items-end gap-1.5">
          <textarea
            ref={inputRef}
            rows={2}
            maxLength={3600}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(input);
              }
            }}
            placeholder={
              locale === 'en'
                ? 'Message OmniGennie... (Enter to send)'
                : '輸入訊息…（Enter 送出）'
            }
            className="citadel-textarea !py-1.5 !px-2.5 !text-xs resize-none flex-1"
          />
          <OmniIconButton
            icon="icon-gennie-ask"
            variant="accent"
            locale={locale}
            loading={thinking}
            disabled={thinking || !input.trim()}
            onClick={() => void sendMessage(input)}
            className="!min-h-[44px] !min-w-[44px]"
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-[10px] citadel-sans text-[var(--ink-muted)]">
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeHistory}
                onChange={(e) => setIncludeHistory(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              <span>{locale === 'en' ? 'Memory Context' : '記憶上下文'}</span>
            </label>
            <span className="tabular-nums opacity-75">{input.length}/3600</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExportMarkdown}
              className="citadel-btn-ghost !py-0.5 !px-2 !text-[10px]"
            >
              ⬇ 匯出 .md
            </button>
            <button
              type="button"
              onClick={handleClearChat}
              className="citadel-btn-ghost !py-0.5 !px-2 !text-[10px] text-rose-700"
            >
              🗑 清空
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
