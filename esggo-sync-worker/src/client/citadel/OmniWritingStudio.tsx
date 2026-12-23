import React, { useEffect, useMemo, useState } from 'react';
import {
  aiExpandWriting,
  aiSummarizeWriting,
  aiTranslateWriting,
  analyzeAndFormatPastedText,
  computeWritingMetrics,
  type TranslateTargetLang,
} from '../omniWriterEngine';

const AI_ASSIST_PREF_KEY = 'omnikey_ai_writer_enabled';

interface OmniWritingStudioProps {
  readonly mode: 'note' | 'diary' | 'daily';
  readonly title: string;
  readonly onTitleChange: (next: string) => void;
  readonly content: string;
  readonly onContentChange: (next: string) => void;
  readonly originalText: string;
  readonly onOriginalTextChange: (next: string) => void;
  readonly onAutoSuggestedTags?: (tags: readonly string[]) => void;
  readonly aiArtifactEquipped: boolean;
  readonly onOpenModuleEquip: () => void;
  readonly placeholder?: string;
  readonly titlePlaceholder?: string;
  readonly disabled?: boolean;
  readonly saveLabel?: string;
  readonly onSave?: () => void;
  readonly onShowToast: (msg: string) => void;
}

export function OmniWritingStudio({
  mode,
  title,
  onTitleChange,
  content,
  onContentChange,
  originalText,
  onOriginalTextChange,
  onAutoSuggestedTags,
  aiArtifactEquipped,
  onOpenModuleEquip,
  placeholder = '在寬敞的筆記空間中自由撰寫，或直接貼上長段落文章…',
  titlePlaceholder = '標題（貼上文章時 AI 會自動抓取標題，或手動輸入）',
  disabled = false,
  saveLabel,
  onSave,
  onShowToast,
}: OmniWritingStudioProps) {
  const [aiAssistOn, setAiAssistOn] = useState<boolean>(() => {
    if (typeof localStorage === 'undefined') return true;
    return localStorage.getItem(AI_ASSIST_PREF_KEY) !== '0';
  });
  const [keepOriginalAppendix, setKeepOriginalAppendix] = useState(false);
  const [showOriginalDrawer, setShowOriginalDrawer] = useState(false);
  const [translateTarget, setTranslateTarget] = useState<TranslateTargetLang>('auto');
  const [bilingualTranslate, setBilingualTranslate] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [lastAiBanner, setLastAiBanner] = useState<string | null>(null);

  const metrics = useMemo(() => computeWritingMetrics(content), [content]);
  const aiReady = aiArtifactEquipped && aiAssistOn;

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  const toggleAiAssist = () => {
    const next = !aiAssistOn;
    setAiAssistOn(next);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AI_ASSIST_PREF_KEY, next ? '1' : '0');
    }
    onShowToast(
      next
        ? '🤖 AI 助寫已開啟：貼上段落自動最佳化排版、抓標題與列點！'
        : '✍️ AI 助寫已關閉：切為純淨手寫模式，貼上文章保留 100% 原文不改寫。'
    );
  };

  /** 確保原文已安全備份（避免 AI 操作覆蓋前找不到原文） */
  const snapshotOriginalIfEmpty = (sourceText: string) => {
    if (!originalText.trim() && sourceText.trim()) {
      onOriginalTextChange(sourceText.trim());
    }
  };

  /** 貼上長段落時：若已裝備【創世鵝毛筆】且開啟 AI 助寫，自動最佳實踐排版 + 抓標題 + 保留原文 */
  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (!aiReady || disabled) return;
    const pasted = e.clipboardData.getData('text/plain');
    if (!pasted || pasted.trim().length < 35) return;

    // 只有當目前畫布為空，或是貼上多行／長段落時自動介入最佳化
    const hasParagraphs = pasted.includes('\n') || pasted.trim().length >= 60;
    if (!hasParagraphs) return;

    e.preventDefault();
    const rawCombined = content.trim() ? `${content.trim()}\n\n${pasted.trim()}` : pasted.trim();
    onOriginalTextChange(rawCombined);

    const analyzed = analyzeAndFormatPastedText(rawCombined, {
      includeOriginalAppendix: keepOriginalAppendix,
    });
    if (!title.trim() || title.endsWith('每日筆記')) {
      onTitleChange(analyzed.title);
    }
    onContentChange(analyzed.formattedMarkdown);
    onAutoSuggestedTags?.(analyzed.tags);
    const msg = `✨ 已自動抓取標題【${analyzed.title.slice(0, 14)}】並整理成 ${analyzed.bullets.length} 條重點列點（原文已完整備份）`;
    setLastAiBanner(msg);
    onShowToast(msg);
  };

  const handleSmartFormat = () => {
    if (!content.trim() || !aiArtifactEquipped) return;
    snapshotOriginalIfEmpty(content);
    const source = originalText.trim() || content.trim();
    const analyzed = analyzeAndFormatPastedText(source, {
      includeOriginalAppendix: keepOriginalAppendix,
    });
    onTitleChange(analyzed.title);
    onContentChange(analyzed.formattedMarkdown);
    onAutoSuggestedTags?.(analyzed.tags);
    const msg = `✨ 最佳化排版完成：自動抓標題 ＋ ${analyzed.bullets.length} 條重點列點`;
    setLastAiBanner(msg);
    onShowToast(msg);
  };

  const handleExpand = async () => {
    if (!content.trim() || busyAction || !aiArtifactEquipped) return;
    snapshotOriginalIfEmpty(content);
    setBusyAction('expand');
    try {
      const res = await aiExpandWriting(content, mode);
      onContentChange(res.text);
      setLastAiBanner(res.note);
      onShowToast(res.note);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSummarize = async () => {
    if (!content.trim() || busyAction || !aiArtifactEquipped) return;
    snapshotOriginalIfEmpty(content);
    setBusyAction('summarize');
    try {
      const res = await aiSummarizeWriting(content);
      onContentChange(res.text);
      setLastAiBanner(res.note);
      onShowToast(res.note);
    } finally {
      setBusyAction(null);
    }
  };

  const handleTranslate = async () => {
    if (!content.trim() || busyAction || !aiArtifactEquipped) return;
    snapshotOriginalIfEmpty(content);
    setBusyAction('translate');
    try {
      const res = await aiTranslateWriting(content, translateTarget, bilingualTranslate);
      onContentChange(res.text);
      setLastAiBanner(res.note);
      onShowToast(res.note);
    } finally {
      setBusyAction(null);
    }
  };

  const handleRestoreOriginal = () => {
    if (!originalText.trim()) {
      onShowToast('目前尚無備份原文可還原');
      return;
    }
    onContentChange(originalText);
    setLastAiBanner('📄 已一鍵還原為原始未改寫文章');
    onShowToast('📄 已還原保留之原文內容');
  };

  const renderEditorBody = (isFull: boolean) => (
    <div className={`space-y-2 ${isFull ? 'flex-1 flex flex-col min-h-0' : ''}`}>
      {/* 標題輸入列 ＋ 全螢幕展開鈕 */}
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          disabled={disabled}
          placeholder={titlePlaceholder}
          className="citadel-input flex-1 !py-2 !text-[14px] font-bold bg-[#fffef9]"
        />
        <button
          type="button"
          onClick={() => setFullscreen((v) => !v)}
          className="px-2.5 py-2 rounded-lg border border-[var(--gold-dark)] bg-[#fffdf7] text-[11px] citadel-sans font-bold text-[var(--gold-dark)] hover:brightness-95 cursor-pointer shrink-0"
          title={isFull ? '縮小回分頁檢視 (ESC)' : '展開成筆記軟體全螢幕沉浸大畫布'}
        >
          {isFull ? '✕ 收合' : '⛶ 大畫布'}
        </button>
      </div>

      {/* AI 助寫工具列（由系統神具 OM01-012 創世鵝毛筆 驅動：拔掉即消失） */}
      {aiArtifactEquipped ? (
        <div className="rounded-xl border border-[var(--gold)] bg-gradient-to-r from-[#fffdf7] via-[#f9f3e3] to-[#edf8fa] p-2 space-y-1.5">
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleAiAssist}
                className={`px-2 py-0.5 rounded-full text-[10px] citadel-sans font-bold border cursor-pointer transition ${
                  aiAssistOn
                    ? 'bg-[#006f85] text-white border-[#005566]'
                    : 'bg-white text-[var(--ink-muted)] border-[var(--border-line)]'
                }`}
                title="開啟時：貼上段落自動最佳化排版、抓取標題並備份原文；關閉時：純手寫模式"
              >
                {aiAssistOn ? '🪶 AI助寫：開' : '✍️ AI助寫：關'}
              </button>
              <label className="inline-flex items-center gap-1 text-[10px] citadel-sans text-[var(--ink-muted)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={keepOriginalAppendix}
                  onChange={(e) => setKeepOriginalAppendix(e.target.checked)}
                  className="accent-[var(--accent-dark)]"
                />
                <span>排版附原文</span>
              </label>
            </div>

            <div className="flex items-center gap-1 text-[10px] citadel-sans text-[var(--ink-muted)] tabular-nums">
              <span>{metrics.chars} 字</span>
              <span>·</span>
              <span>{metrics.paragraphs} 段</span>
              {metrics.readMinutes > 0 && <span>· 約 {metrics.readMinutes} 分</span>}
            </div>
          </div>

          {aiAssistOn && (
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                disabled={disabled || !content.trim() || Boolean(busyAction)}
                onClick={handleSmartFormat}
                className="px-2 py-1 rounded-lg border border-[var(--accent)] bg-white text-[10.5px] citadel-sans font-bold text-[var(--accent-dark)] hover:bg-[#e6f7fa] disabled:opacity-40 cursor-pointer"
                title="自動分析段落，最佳化 Markdown 排版、重點列點並抓取標題"
              >
                ✨ 排版列點
              </button>
              <button
                type="button"
                disabled={disabled || !content.trim() || Boolean(busyAction)}
                onClick={() => void handleExpand()}
                className="px-2 py-1 rounded-lg border border-[var(--gold-dark)] bg-white text-[10.5px] citadel-sans font-bold text-[var(--gold-dark)] hover:bg-[#f6ecd2] disabled:opacity-40 cursor-pointer"
                title="保留原本字句並讓 AI 增量擴寫深度觀點與行動建議"
              >
                {busyAction === 'expand' ? '⏳ 擴寫中…' : '➕ AI擴寫'}
              </button>
              <button
                type="button"
                disabled={disabled || !content.trim() || Boolean(busyAction)}
                onClick={() => void handleSummarize()}
                className="px-2 py-1 rounded-lg border border-amber-600/60 bg-white text-[10.5px] citadel-sans font-bold text-amber-800 hover:bg-amber-50 disabled:opacity-40 cursor-pointer"
                title="濃縮為一句話結論＋核心精華列點"
              >
                {busyAction === 'summarize' ? '⏳ 濃縮中…' : '🗜️ 摘要濃縮'}
              </button>

              {/* 一鍵翻譯 ＋ 語言選擇 ＋ 雙語對照 */}
              <div className="inline-flex items-center rounded-lg border border-indigo-500/60 bg-white overflow-hidden">
                <button
                  type="button"
                  disabled={disabled || !content.trim() || Boolean(busyAction)}
                  onClick={() => void handleTranslate()}
                  className="px-2 py-1 text-[10.5px] citadel-sans font-bold text-indigo-800 hover:bg-indigo-50 disabled:opacity-40 cursor-pointer"
                  title="一鍵翻譯（預設自動 中⇄英）"
                >
                  {busyAction === 'translate' ? '⏳ 翻譯中…' : '🌐 翻譯'}
                </button>
                <select
                  value={translateTarget}
                  onChange={(e) => setTranslateTarget(e.target.value as TranslateTargetLang)}
                  aria-label="選擇翻譯目標語言"
                  className="bg-indigo-50/70 text-[10px] citadel-sans font-bold text-indigo-900 px-1 py-1 border-l border-indigo-200 outline-none cursor-pointer"
                >
                  <option value="auto">中⇄英</option>
                  <option value="en">→英</option>
                  <option value="zh-TW">→繁中</option>
                  <option value="ja">→日</option>
                </select>
                <button
                  type="button"
                  onClick={() => setBilingualTranslate((v) => !v)}
                  className={`px-1.5 py-1 text-[9.5px] citadel-sans font-bold border-l border-indigo-200 cursor-pointer ${
                    bilingualTranslate ? 'bg-indigo-600 text-white' : 'text-indigo-700'
                  }`}
                  title={bilingualTranslate ? '翻譯時保留雙語對照' : '翻譯時直接替換譯文'}
                >
                  {bilingualTranslate ? '雙語' : '替換'}
                </button>
              </div>

              {/* 保留／還原原文 */}
              {originalText.trim() && (
                <button
                  type="button"
                  onClick={() => setShowOriginalDrawer((v) => !v)}
                  className="px-2 py-1 rounded-lg border border-emerald-600/60 bg-emerald-50 text-[10.5px] citadel-sans font-bold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                >
                  📄 原文{showOriginalDrawer ? '▴' : '▾'}
                </button>
              )}
            </div>
          )}

          {lastAiBanner && aiAssistOn && (
            <div className="flex items-center justify-between gap-2 text-[10px] citadel-sans text-[#005e70] bg-white/80 rounded-lg px-2 py-1 border border-[var(--accent)]/30">
              <span className="truncate">{lastAiBanner}</span>
              {originalText.trim() && (
                <button
                  type="button"
                  onClick={handleRestoreOriginal}
                  className="text-[10px] font-bold text-[#8f6b28] underline shrink-0 cursor-pointer"
                >
                  ↶ 還原原文
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[var(--gold-dark)] bg-[#f8f2e4] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10.5px] citadel-sans">
          <span className="text-[var(--ink-muted)] truncate">
            🔒 已拔除【OM01-012 創世鵝毛筆】· 純手寫大畫布（{metrics.chars} 字）
          </span>
          <button
            type="button"
            onClick={onOpenModuleEquip}
            className="px-2 py-0.5 rounded-md bg-[#c9a14a] text-white font-bold text-[10px] shrink-0 cursor-pointer"
          >
            🪶 裝回 AI 神具
          </button>
        </div>
      )}

      {/* 寬敞筆記軟體等級主編輯畫布 */}
      <textarea
        rows={isFull ? 18 : 9}
        value={content}
        onChange={(e) => onContentChange(e.target.value)}
        onPaste={handlePaste}
        disabled={disabled}
        placeholder={placeholder}
        className={`citadel-textarea w-full bg-[#fffef9] !text-[15px] !leading-[1.75] tracking-[0.01em] text-[#221d16] !p-3.5 rounded-xl border-[1.5px] border-[var(--gold)]/70 focus:border-[var(--accent)] shadow-inner resize-y ${
          isFull ? 'flex-1 min-h-[52dvh]' : 'min-h-[225px]'
        }`}
      />

      {/* 保留原文對照＆一鍵還原抽屜 */}
      {showOriginalDrawer && originalText.trim() && (
        <div className="rounded-xl border border-emerald-600/50 bg-emerald-50/75 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] citadel-sans font-bold text-emerald-900">
              📄 已保留之原始文章（{originalText.trim().length} 字）
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleRestoreOriginal}
                className="px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[10px] citadel-sans font-bold cursor-pointer"
              >
                ↶ 還原為原文
              </button>
              <button
                type="button"
                onClick={() => {
                  onContentChange(`${content.trim()}\n\n---\n### 📄 保留原文\n${originalText.trim()}`);
                  onShowToast('📄 已將原文附加至目前筆記底部');
                }}
                className="px-2 py-0.5 rounded-md border border-emerald-700 bg-white text-emerald-900 text-[10px] citadel-sans font-bold cursor-pointer"
              >
                ＋ 附於文末
              </button>
            </div>
          </div>
          <pre className="text-[11.5px] citadel-sans text-emerald-950 whitespace-pre-wrap leading-relaxed max-h-36 overflow-y-auto bg-white/80 rounded-lg p-2 border border-emerald-200">
            {originalText}
          </pre>
        </div>
      )}

      {isFull && onSave && saveLabel && (
        <button
          type="button"
          onClick={() => {
            onSave();
            setFullscreen(false);
          }}
          className="citadel-btn-primary w-full !py-2.5 !text-sm"
        >
          {saveLabel}
        </button>
      )}
    </div>
  );

  return (
    <>
      {renderEditorBody(false)}

      {/* 全螢幕筆記軟體級沉浸寫作工作站 */}
      {fullscreen && (
        <div
          className="fixed inset-0 z-[160] bg-[#14110d]/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 citadel-fade"
          role="dialog"
          aria-modal="true"
          aria-label="萬能全螢幕沉浸撰寫空間"
        >
          <div className="w-full max-w-[780px] h-[94dvh] rounded-2xl border-2 border-[var(--gold-dark)] bg-[#f7f1e3] p-3.5 sm:p-5 shadow-2xl flex flex-col gap-2.5">
            <div className="flex items-center justify-between border-b border-[var(--border-line)] pb-2 shrink-0">
              <div>
                <div className="text-[9.5px] citadel-sans font-bold tracking-[2px] text-[var(--accent-dark)]">
                  OMNI WRITING STUDIO · 沉浸大畫布
                </div>
                <div className="text-sm font-bold text-[#2a241c]">
                  {mode === 'daily'
                    ? '📅 每日筆記・全螢幕撰寫室'
                    : mode === 'diary'
                      ? '✒ 主堡日誌・記憶琥珀大畫布'
                      : '🧠 萬能筆記 OmniNote・第二大腦撰寫室'}
                </div>
              </div>
              <span className="text-[10.5px] citadel-sans text-[var(--ink-muted)]">
                ESC 隨時收合
              </span>
            </div>
            {renderEditorBody(true)}
          </div>
        </div>
      )}
    </>
  );
}
