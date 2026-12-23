import { useMemo, useState } from 'react';
import { OMNI_12_ELEMENTS, OMNI_TAG_PRESETS, type OmniElementId } from '../rpgCatalog';
import {
  askKnowledgeCloneCloudOrLocal,
  compileArticleWithAiOrLocal,
  findRelatedOmniNotes,
  getOmniTagStats,
  normalizeOmniTag,
  type KnowledgeCloneAnswer,
  type OmniNoteDraft,
  type RpgAppState,
} from '../rpgStore';
import { OmniIconButton, SafeDeleteButton } from './OmniIcons';

interface OmniNoteTabProps {
  readonly state: RpgAppState;
  readonly isLayoutLocked: boolean;
  readonly onSaveOmniNote: (draft: {
    title: string;
    summary: string;
    snippets: string[];
    rawText: string;
    tags: string[];
    elementId: OmniElementId;
  }) => void;
  readonly onAddTag: (noteId: string, tag: string) => void;
  readonly onRemoveTag: (noteId: string, tag: string) => void;
  readonly onDeleteNote: (noteId: string) => void;
  readonly onSnippetToQuest: (snippet: string, noteTitle: string) => void;
  readonly onSnippetToCard: (snippet: string, elementId: OmniElementId) => void;
  readonly onCloneQueried: () => void;
  readonly onShowToast: (msg: string) => void;
}

const SAMPLE_ARTICLE = `# AI 時代的第二大腦與個人知識複利

在資訊過載的時代，單純收藏文章無法帶來真正的成長，唯有經過拆解與重組才能成為個人智庫。
1. 貼上文章後應先抓取核心標題，提煉出 3 到 5 個可獨立運作的知識片段。
2. 搭配統一的 #OmniTag 萬能標籤（例如 #第二大腦、#AI與架構、#高效生產力），讓跨領域知識自動產生關聯。
3. 透過萬能知識分身持續提問與復盤，把靜態筆記轉化為具體行動特急件，實現自我進化與無限複利。`;

export function OmniNoteTab({
  state,
  isLayoutLocked,
  onSaveOmniNote,
  onAddTag,
  onRemoveTag,
  onDeleteNote,
  onSnippetToQuest,
  onSnippetToCard,
  onCloneQueried,
  onShowToast,
}: OmniNoteTabProps) {
  // AI 編撰器狀態
  const [rawArticle, setRawArticle] = useState('');
  const [compiling, setCompiling] = useState(false);
  const [draft, setDraft] = useState<OmniNoteDraft | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSummary, setDraftSummary] = useState('');
  const [draftSnippets, setDraftSnippets] = useState<string[]>([]);
  const [draftTags, setDraftTags] = useState<string[]>([]);
  const [draftElement, setDraftElement] = useState<OmniElementId>('omni_memory');
  const [newDraftTag, setNewDraftTag] = useState('');

  // 萬能知識分身問答狀態
  const [cloneQuery, setCloneQuery] = useState('');
  const [cloneThinking, setCloneThinking] = useState(false);
  const [cloneAnswer, setCloneAnswer] = useState<KnowledgeCloneAnswer | null>(null);

  // 智庫篩選與標籤狀態
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [inlineTagInputs, setInlineTagInputs] = useState<Record<string, string>>({});

  const tagStats = useMemo(() => getOmniTagStats(state), [state.omniNotes]);
  const totalSnippets = useMemo(
    () => state.omniNotes.reduce((sum, n) => sum + n.snippets.length, 0),
    [state.omniNotes]
  );

  const handleCompile = async (sourceText?: string) => {
    const text = (sourceText ?? rawArticle).trim();
    if (!text) {
      onShowToast('請先貼上文章或筆記內容，AI 編撰器會自動抓取標題與拆解知識片段！');
      return;
    }
    setCompiling(true);
    try {
      const compiled = await compileArticleWithAiOrLocal(text, state);
      setDraft(compiled);
      setDraftTitle(compiled.title);
      setDraftSummary(compiled.summary);
      setDraftSnippets([...compiled.snippets]);
      setDraftTags([...compiled.tags]);
      setDraftElement(compiled.elementId);
      onShowToast(
        `✍️ AI 編撰完成：自動抓取標題【${compiled.title.slice(0, 14)}】與 ${compiled.snippets.length} 條知識片段`
      );
    } finally {
      setCompiling(false);
    }
  };

  const handleAddDraftTag = (raw: string) => {
    const t = normalizeOmniTag(raw);
    if (!t) return;
    if (!draftTags.includes(t)) setDraftTags((prev) => [...prev, t]);
    setNewDraftTag('');
  };

  const handleCommitNote = () => {
    if (!draftTitle.trim() || draftSnippets.filter((s) => s.trim()).length === 0) {
      onShowToast('請確認標題與至少 1 條知識片段');
      return;
    }
    onSaveOmniNote({
      title: draftTitle,
      summary: draftSummary,
      snippets: draftSnippets.filter((s) => s.trim()),
      rawText: rawArticle,
      tags: draftTags,
      elementId: draftElement,
    });
    setRawArticle('');
    setDraft(null);
    setDraftTitle('');
    setDraftSummary('');
    setDraftSnippets([]);
    setDraftTags([]);
  };

  const handleAskClone = async () => {
    const q = cloneQuery.trim();
    if (!q || cloneThinking) return;
    setCloneThinking(true);
    try {
      const res = await askKnowledgeCloneCloudOrLocal(q, state);
      setCloneAnswer(res);
      setCloneQuery('');
      onCloneQueried();
    } finally {
      setCloneThinking(false);
    }
  };

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.omniNotes.filter((n) => {
      if (activeTag && !n.tags.includes(activeTag)) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.summary.toLowerCase().includes(q) ||
        n.snippets.some((s) => s.toLowerCase().includes(q)) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [state.omniNotes, activeTag, search]);

  return (
    <div className="citadel-fade space-y-3">
      {/* 智庫狀態標頭 */}
      <div className="citadel-panel !py-2 bg-gradient-to-r from-[#fffdf7] to-[rgba(0,168,198,0.09)] border-[var(--accent)]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-[var(--gold-dark)]">
              🧠 萬能筆記 OmniNote · 第二大腦萬能智庫
            </div>
            <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)]">
              {state.omniNotes.length} 篇智庫筆記 · {totalSnippets} 條知識片段 · {tagStats.length} 個 #OmniTag
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setRawArticle(SAMPLE_ARTICLE);
              void handleCompile(SAMPLE_ARTICLE);
            }}
            className="citadel-btn-ghost !text-[10px] shrink-0"
            title="一鍵套用範例文章體驗 AI 自動抓標題、拆片段與配標籤"
          >
            ✨ 範例試用
          </button>
        </div>
      </div>

      {/* 1. AI 編撰器（貼上文章 → 自動抓取標題、拆解知識片段、配 OmniTag） */}
      <div className="citadel-panel space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[var(--gold-dark)]">✍️ AI 編撰器（文章轉知識片段）</span>
          <span className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">+40 XP · +25 精靈共鳴</span>
        </div>

        <textarea
          rows={3}
          value={rawArticle}
          onChange={(e) => setRawArticle(e.target.value)}
          disabled={isLayoutLocked}
          placeholder="直接貼上任意文章、閱讀摘錄或會議紀錄，點擊下方 AI 編撰即可自動抓取標題、拆解知識片段並推薦 #OmniTag..."
          className="citadel-textarea !text-xs"
        />

        <button
          type="button"
          disabled={isLayoutLocked || compiling || !rawArticle.trim()}
          onClick={() => void handleCompile()}
          className="citadel-btn-accent w-full !py-2 disabled:opacity-40"
        >
          {compiling ? '✨ AI 編撰解析中…' : '✨ AI 自動抓取標題・拆解片段・配萬能標籤'}
        </button>

        {/* AI 編撰結果預覽與微調 */}
        {draft && (
          <div className="pt-2 border-t border-[var(--border-line)] space-y-2">
            <div className="flex items-center justify-between text-[10px] citadel-sans font-bold text-[var(--accent-dark)]">
              <span>✦ AI 編撰草稿（可直接微調後收入智庫）</span>
              <span>{draft.compilerSource === 'workers-ai' ? 'Cloudflare Workers AI' : '本地智慧編撰'}</span>
            </div>

            <div>
              <label className="text-[10.5px] font-bold text-[var(--gold-dark)] block mb-0.5">
                自動抓取標題
              </label>
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                className="citadel-input !py-1.5 !text-xs font-bold"
              />
            </div>

            <div>
              <label className="text-[10.5px] font-bold text-[var(--gold-dark)] block mb-0.5">
                核心摘要
              </label>
              <textarea
                rows={2}
                value={draftSummary}
                onChange={(e) => setDraftSummary(e.target.value)}
                className="citadel-textarea !py-1.5 !text-xs"
              />
            </div>

            {/* 拆解知識片段列表 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold text-[var(--gold-dark)]">
                  整理知識片段 ({draftSnippets.length})
                </span>
                <button
                  type="button"
                  onClick={() => setDraftSnippets((prev) => [...prev, ''])}
                  className="text-[10px] citadel-sans text-[var(--accent-dark)] font-bold"
                >
                  ＋ 補一片段
                </button>
              </div>
              {draftSnippets.map((s, idx) => (
                <div key={`ds-${idx}`} className="flex gap-1 items-center">
                  <input
                    type="text"
                    value={s}
                    onChange={(e) =>
                      setDraftSnippets((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                    }
                    className="citadel-input !py-1 !text-[11.5px]"
                  />
                  <button
                    type="button"
                    onClick={() => setDraftSnippets((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-xs text-[#9e4747] px-1"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            {/* 萬能標籤 OmniTag 配置 */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold text-[var(--gold-dark)]">🏷️ 萬能標籤 OmniTag</span>
                <select
                  value={draftElement}
                  onChange={(e) => setDraftElement(e.target.value as OmniElementId)}
                  className="citadel-select !w-auto !py-0.5 !px-1.5 !text-[10px]"
                  aria-label="對應 12 大元素"
                >
                  {OMNI_12_ELEMENTS.map((el) => (
                    <option key={el.id} value={el.id}>
                      {el.glyph} {el.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap gap-1">
                {draftTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] citadel-sans font-bold bg-[rgba(0,168,198,0.12)] text-[var(--accent-dark)] border border-[var(--accent)]"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => setDraftTags((prev) => prev.filter((t) => t !== tag))}
                      className="hover:text-red-700"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex gap-1">
                <input
                  type="text"
                  value={newDraftTag}
                  onChange={(e) => setNewDraftTag(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddDraftTag(newDraftTag)}
                  placeholder="自訂 #OmniTag（按 Enter 加入）"
                  className="citadel-input !py-1 !text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => handleAddDraftTag(newDraftTag)}
                  className="citadel-btn-ghost !text-[10.5px] shrink-0"
                >
                  ＋ 標籤
                </button>
              </div>

              <div className="flex flex-wrap gap-1">
                {OMNI_TAG_PRESETS.filter((p) => !draftTags.includes(p.tag))
                  .slice(0, 5)
                  .map((p) => (
                    <button
                      key={p.tag}
                      type="button"
                      onClick={() => handleAddDraftTag(p.tag)}
                      className="text-[9.5px] citadel-sans px-1.5 py-0.5 rounded border border-[var(--border-line)] text-[var(--ink-muted)] hover:border-[var(--accent)]"
                    >
                      ＋{p.tag}
                    </button>
                  ))}
              </div>
            </div>

            <button type="button" onClick={handleCommitNote} className="citadel-btn-primary !py-2">
              💾 收入萬能智庫｜成為第二大腦 (+40 XP · +20 碎片)
            </button>
          </div>
        )}
      </div>

      {/* 2. 萬能知識分身問答（第二大腦 RAG 對話） */}
      <div className="citadel-panel space-y-2 border-[var(--gold)]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[var(--gold-dark)]">🧬 萬能知識分身（問你的第二大腦）</span>
          <span className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">自動檢索智庫引述</span>
        </div>
        <div className="flex gap-1.5">
          <input
            type="text"
            value={cloneQuery}
            onChange={(e) => setCloneQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void handleAskClone()}
            placeholder="問問你的知識分身：我智庫裡關於第二大腦與複利的重點是什麼？"
            className="citadel-input !py-1.5 !text-xs"
          />
          <button
            type="button"
            disabled={cloneThinking || !cloneQuery.trim()}
            onClick={() => void handleAskClone()}
            className="citadel-btn-accent shrink-0 disabled:opacity-40"
          >
            {cloneThinking ? '檢索中…' : '詢問分身'}
          </button>
        </div>

        {cloneAnswer && (
          <div className="rounded-lg bg-[rgba(236,226,204,0.5)] border border-[var(--gold)] p-2.5 space-y-1.5">
            <div className="flex justify-between text-[10px] citadel-sans font-bold text-[var(--accent-dark)]">
              <span>🧬 知識分身回覆</span>
              <span>{cloneAnswer.source === 'workers-ai-rag' ? 'Workers AI + 第二大腦 RAG' : '第二大腦語意檢索'}</span>
            </div>
            <p className="text-xs citadel-sans text-[var(--ink)] whitespace-pre-line leading-relaxed">
              {cloneAnswer.answer}
            </p>
            {cloneAnswer.citations.length > 0 && (
              <div className="pt-1 border-t border-[var(--border-line)] flex flex-wrap gap-1">
                {cloneAnswer.citations.map((c, idx) => (
                  <span
                    key={`${c.title}-${idx}`}
                    className="text-[9.5px] citadel-sans px-1.5 py-0.5 rounded bg-[#fffdf7] border border-[var(--border-line)] text-[var(--gold-dark)]"
                  >
                    📎 {c.title}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. 萬能標籤 OmniTag 雲端篩選與智庫列表 */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="citadel-divider-title !my-1">🏷️ 萬能智庫筆記（{filteredNotes.length}）</div>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜尋標題/片段/標籤..."
            className="citadel-input !w-36 !py-1 !text-[11px]"
          />
        </div>

        {/* OmniTag 互動雲 */}
        {tagStats.length > 0 && (
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setActiveTag(null)}
              className={`text-[10px] citadel-sans px-2 py-0.5 rounded-full border transition cursor-pointer ${
                activeTag === null
                  ? 'bg-[var(--gold)] text-[#2a241c] border-[var(--gold-dark)] font-bold'
                  : 'bg-[#fffdf7] text-[var(--ink-muted)] border-[var(--border-line)]'
              }`}
            >
              全部 ({state.omniNotes.length})
            </button>
            {tagStats.map(({ tag, count }) => (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                className={`text-[10px] citadel-sans px-2 py-0.5 rounded-full border transition cursor-pointer ${
                  activeTag === tag
                    ? 'bg-[var(--accent)] text-white border-[var(--accent-dark)] font-bold'
                    : 'bg-[#fffdf7] text-[var(--accent-dark)] border-[var(--border-line)] hover:border-[var(--accent)]'
                }`}
              >
                {tag} ({count})
              </button>
            ))}
          </div>
        )}

        {/* 智庫筆記卡片 */}
        {filteredNotes.length === 0 ? (
          <div className="citadel-panel text-center text-xs citadel-sans text-[var(--ink-muted)]">
            沒有符合條件的萬能筆記，貼上一篇文章讓 AI 編撰器為你整理吧！
          </div>
        ) : (
          <div className="space-y-2">
            {filteredNotes.map((note) => {
              const el = OMNI_12_ELEMENTS.find((e) => e.id === note.elementId);
              const related = findRelatedOmniNotes(state, note.id);
              const tagDraft = inlineTagInputs[note.id] ?? '';

              return (
                <article key={note.id} className="citadel-panel space-y-2 border-l-4 border-l-[var(--accent)]">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold text-[var(--ink)] leading-snug">
                        {el?.glyph ?? '🧠'} {note.title}
                      </div>
                      <div className="text-[10px] citadel-sans text-[var(--ink-muted)] mt-0.5">
                        {note.createdAt} · {el?.name ?? '記憶儲存'} · {note.snippets.length} 條知識片段
                      </div>
                    </div>
                    {!isLayoutLocked && (
                      <SafeDeleteButton onConfirm={() => onDeleteNote(note.id)} />
                    )}
                  </div>

                  <p className="text-[11.5px] citadel-sans text-[var(--ink-muted)] bg-[rgba(236,226,204,0.4)] rounded px-2 py-1.5 leading-relaxed">
                    {note.summary}
                  </p>

                  {/* 知識片段清單（每條可一鍵轉特急件或煉知識卡） */}
                  <ul className="space-y-1">
                    {note.snippets.map((snippet, idx) => (
                      <li
                        key={`${note.id}-sn-${idx}`}
                        className="text-[11.5px] citadel-sans text-[var(--ink)] flex items-center justify-between gap-2 bg-[#fffdf7] border border-[var(--border-line)] rounded-md px-2 py-1"
                      >
                        <span className="leading-snug">
                          <strong className="text-[var(--gold-dark)]">{idx + 1}.</strong> {snippet}
                        </span>
                        <div className="flex gap-1.5 shrink-0">
                          <OmniIconButton
                            icon="icon-spark-promote"
                            variant="compact"
                            size={18}
                            disabled={isLayoutLocked}
                            onClick={() => onSnippetToQuest(snippet, note.title)}
                          />
                          <OmniIconButton
                            icon="icon-spark-alchemize"
                            variant="compact"
                            size={18}
                            disabled={isLayoutLocked}
                            onClick={() => onSnippetToCard(snippet, note.elementId)}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* 萬能標籤 OmniTag 列 */}
                  <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-[var(--border-line)]">
                    {note.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 text-[10px] citadel-sans px-1.5 py-0.5 rounded-full bg-[rgba(0,168,198,0.1)] text-[var(--accent-dark)]"
                      >
                        <button type="button" onClick={() => setActiveTag(tag)}>
                          {tag}
                        </button>
                        {!isLayoutLocked && (
                          <button
                            type="button"
                            onClick={() => onRemoveTag(note.id, tag)}
                            className="opacity-60 hover:opacity-100"
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                    {!isLayoutLocked && (
                      <input
                        type="text"
                        value={tagDraft}
                        onChange={(e) => setInlineTagInputs((prev) => ({ ...prev, [note.id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && tagDraft.trim()) {
                            onAddTag(note.id, tagDraft);
                            setInlineTagInputs((prev) => ({ ...prev, [note.id]: '' }));
                          }
                        }}
                        placeholder="+Tag"
                        className="citadel-input !w-16 !py-0.5 !px-1.5 !text-[10px]"
                      />
                    )}
                  </div>

                  {/* 第二大腦雙向關聯節點 */}
                  {related.length > 0 && (
                    <div className="text-[10px] citadel-sans text-[var(--ink-muted)] bg-[rgba(201,161,74,0.1)] rounded px-2 py-1">
                      🔗 <strong className="text-[var(--gold-dark)]">關聯智庫：</strong>
                      {related.slice(0, 2).map((r) => `《${r.note.title}》(${r.sharedTags.join(' ')})`).join('、')}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
