import { useMemo, useState } from 'react';
import { OMNI_12_ELEMENTS, OMNI_TAG_PRESETS, type OmniElementId } from '../rpgCatalog';
import {
  KNOWLEDGE_AVATAR_FACETS,
  askKnowledgeCloneCloudOrLocal,
  compileArticleWithAiOrLocal,
  findRelatedOmniNotes,
  getOmniTagStats,
  normalizeOmniTag,
  syncAllSecondBrainNotesToCloud,
  type KnowledgeAvatarFacetId,
  type KnowledgeCloneAnswer,
  type OmniNoteDraft,
  type RpgAppState,
} from '../rpgStore';
import { isSystemModuleActive } from '../tcgRealityEngine';
import { analyzeAndFormatPastedText } from '../omniWriterEngine';
import { OmniWritingStudio } from './OmniWritingStudio';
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
  readonly onAskOmniGennie?: (prompt: string) => void;
  readonly onOpenModuleEquip: () => void;
  readonly onShowToast: (msg: string) => void;
}

const CLONE_HISTORY_STORAGE_KEY = 'omnikey_knowledge_clone_history_v1';
const CLONE_AVATAR_STORAGE_KEY = 'omnikey_knowledge_avatar_v1';

function loadCloneAvatar(): KnowledgeAvatarFacetId {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'sovereign';
    const raw = window.localStorage.getItem(CLONE_AVATAR_STORAGE_KEY);
    if (raw && KNOWLEDGE_AVATAR_FACETS.some((f) => f.id === raw)) {
      return raw as KnowledgeAvatarFacetId;
    }
    return 'sovereign';
  } catch {
    return 'sovereign';
  }
}

interface CloneTurn {
  readonly query: string;
  readonly answer: string;
}

function loadCloneHistory(): CloneTurn[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(CLONE_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is CloneTurn =>
          Boolean(item) && typeof item.query === 'string' && typeof item.answer === 'string'
      )
      .slice(-5);
  } catch {
    return [];
  }
}

function saveCloneHistory(history: readonly CloneTurn[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (history.length === 0) {
      window.localStorage.removeItem(CLONE_HISTORY_STORAGE_KEY);
    } else {
      window.localStorage.setItem(CLONE_HISTORY_STORAGE_KEY, JSON.stringify(history.slice(-5)));
    }
  } catch {
    // ignore storage quota errors
  }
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
  onAskOmniGennie,
  onOpenModuleEquip,
  onShowToast,
}: OmniNoteTabProps) {
  const aiWriterUnlocked = isSystemModuleActive(state, 'ai_writer');

  // AI 編撰器＆筆記大畫布狀態
  const [rawArticle, setRawArticle] = useState('');
  const [originalBackup, setOriginalBackup] = useState('');
  const [compiling, setCompiling] = useState(false);
  const [draft, setDraft] = useState<OmniNoteDraft | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSummary, setDraftSummary] = useState('');
  const [draftSnippets, setDraftSnippets] = useState<string[]>([]);
  const [draftTags, setDraftTags] = useState<string[]>([]);
  const [draftElement, setDraftElement] = useState<OmniElementId>('omni_memory');
  const [newDraftTag, setNewDraftTag] = useState('');

  // 萬能知識分身問答狀態（支援多輪記憶持久化與反芻回寫）
  const [cloneQuery, setCloneQuery] = useState('');
  const [cloneThinking, setCloneThinking] = useState(false);
  const [cloneAnswer, setCloneAnswer] = useState<KnowledgeCloneAnswer | null>(null);
  const [lastCloneQuestion, setLastCloneQuestion] = useState('');
  const [cloneHistory, setCloneHistory] = useState<CloneTurn[]>(() => loadCloneHistory());
  const [cloneAvatar, setCloneAvatar] = useState<KnowledgeAvatarFacetId>(() => loadCloneAvatar());
  const [secondaryAvatar, setSecondaryAvatar] = useState<KnowledgeAvatarFacetId | ''>('');

  // 智庫篩選與標籤狀態
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [inlineTagInputs, setInlineTagInputs] = useState<Record<string, string>>({});
  const [syncingVectors, setSyncingVectors] = useState(false);

  const handleSyncAllVectors = async () => {
    if (syncingVectors || state.omniNotes.length === 0) return;
    setSyncingVectors(true);
    try {
      const res = await syncAllSecondBrainNotesToCloud(state.omniNotes);
      if (res.synced === 0 && res.failed === 0) {
        onShowToast('☁️ 目前為離線模式，請先登入雲端帳號以同步 pgvector 向量庫');
      } else {
        onShowToast(`☁️ 已將 ${res.synced}/${res.total} 篇萬能筆記同步至雲端向量庫`);
      }
    } finally {
      setSyncingVectors(false);
    }
  };

  const tagStats = useMemo(() => getOmniTagStats(state), [state.omniNotes]);
  const totalSnippets = useMemo(
    () => state.omniNotes.reduce((sum, n) => sum + n.snippets.length, 0),
    [state.omniNotes]
  );

  const handleCompile = async (sourceText?: string) => {
    const text = (sourceText ?? rawArticle).trim();
    if (!text) {
      onShowToast('請先輸入或貼上文章內容，編撰器會自動抓取標題、列點並拆解知識片段！');
      return;
    }
    setCompiling(true);
    try {
      const compiled = await compileArticleWithAiOrLocal(text, state);
      const analyzed = analyzeAndFormatPastedText(text);
      setDraft(compiled);
      setDraftTitle(draftTitle.trim() || compiled.title || analyzed.title);
      setDraftSummary(compiled.summary || analyzed.summary);
      setDraftSnippets(
        compiled.snippets.length > 0 ? [...compiled.snippets] : [...analyzed.bullets]
      );
      setDraftTags(Array.from(new Set([...draftTags, ...compiled.tags, ...analyzed.tags])));
      setDraftElement(compiled.elementId);
      onShowToast(
        `✍️ 編撰完成：標題【${(draftTitle.trim() || compiled.title).slice(0, 14)}】與 ${compiled.snippets.length} 條知識片段`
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

  const handleDirectSaveStudio = () => {
    const text = rawArticle.trim();
    if (!text && !draftTitle.trim()) {
      onShowToast('請先寫下筆記內容再收入萬能智庫');
      return;
    }
    const analyzed = analyzeAndFormatPastedText(text || draftTitle);
    const finalTitle = draftTitle.trim() || analyzed.title;
    const finalSnippets =
      draftSnippets.filter((s) => s.trim()).length > 0
        ? draftSnippets.filter((s) => s.trim())
        : analyzed.bullets.length > 0
          ? [...analyzed.bullets]
          : [text.slice(0, 140)];
    onSaveOmniNote({
      title: finalTitle,
      summary: draftSummary.trim() || analyzed.summary,
      snippets: finalSnippets,
      rawText: originalBackup.trim() ? `${text}\n\n---\n【保留原文】\n${originalBackup.trim()}` : text,
      tags: draftTags.length > 0 ? draftTags : [...analyzed.tags],
      elementId: draftElement,
    });
    setRawArticle('');
    setOriginalBackup('');
    setDraft(null);
    setDraftTitle('');
    setDraftSummary('');
    setDraftSnippets([]);
    setDraftTags([]);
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
      rawText: originalBackup.trim()
        ? `${rawArticle}\n\n---\n【保留原文】\n${originalBackup.trim()}`
        : rawArticle,
      tags: draftTags,
      elementId: draftElement,
    });
    setRawArticle('');
    setOriginalBackup('');
    setDraft(null);
    setDraftTitle('');
    setDraftSummary('');
    setDraftSnippets([]);
    setDraftTags([]);
  };

  const handleAskClone = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? cloneQuery).trim();
    if (!q || cloneThinking) return;
    setCloneThinking(true);
    try {
      const res = await askKnowledgeCloneCloudOrLocal(
      q,
      state,
      undefined,
      cloneHistory,
      cloneAvatar,
      secondaryAvatar || undefined
    );
      setCloneAnswer(res);
      setLastCloneQuestion(q);
      setCloneHistory((prev) => {
        const next = [...prev.slice(-4), { query: q, answer: res.answer }];
        saveCloneHistory(next);
        return next;
      });
      if (!overrideQuery) setCloneQuery('');
      onCloneQueried();
    } finally {
      setCloneThinking(false);
    }
  };

  const cloneQuickPrompts = useMemo(() => {
    const prompts: string[] = [];
    const topTag = tagStats[0]?.tag;
    const latestNote = state.omniNotes[0];
    if (topTag) {
      prompts.push(`總結我智庫中 ${topTag} 的核心原則`);
    }
    if (latestNote) {
      prompts.push(`根據「${latestNote.title.slice(0, 14)}」規劃今日行動`);
    }
    prompts.push('找出我目前第二大腦的知識複利關聯');
    return prompts.slice(0, 3);
  }, [tagStats, state.omniNotes]);

  const handleSaveCloneInsightAsNote = () => {
    if (!cloneAnswer) return;
    const title = lastCloneQuestion
      ? `分身洞察：${lastCloneQuestion.slice(0, 26)}`
      : '知識分身反芻洞察';
    const bullets = cloneAnswer.answer
      .split(/\n+/)
      .map((s) => s.replace(/^[-*•\d.)\s]+/, '').trim())
      .filter((s) => s.length >= 4)
      .slice(0, 5);
    const citationTags = cloneAnswer.citations.flatMap((c) => [...c.tags]);
    const activeFacet = KNOWLEDGE_AVATAR_FACETS.find((f) => f.id === cloneAvatar);
    const secFacet = secondaryAvatar
      ? KNOWLEDGE_AVATAR_FACETS.find((f) => f.id === secondaryAvatar)
      : undefined;
    onSaveOmniNote({
      title,
      summary: cloneAnswer.answer.slice(0, 140),
      snippets: bullets.length > 0 ? bullets : [cloneAnswer.answer.slice(0, 160)],
      rawText: `【OAAK 萬代千化知身】主化身：${activeFacet?.name ?? '統御本尊'}${secFacet ? `｜副核：${secFacet.name}` : ''}\n【提問】${lastCloneQuestion || '知識分身查詢'}\n\n【回覆】\n${cloneAnswer.answer}`,
      tags: Array.from(
        new Set([
          '#OAAK',
          '#萬代千化知身',
          activeFacet?.tag ?? '#統御本尊',
          ...(secFacet ? [secFacet.tag] : []),
          '#第二大腦',
          ...citationTags,
        ])
      ).slice(0, 6),
      elementId: 'omni_memory',
    });
    onShowToast('💾 已將知識分身洞察沉澱為萬能筆記並排入向量索引');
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
              🧠 萬能筆記 OmniNote · 第二大腦大畫布
            </div>
            <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)]">
              {state.omniNotes.length} 篇智庫 · {totalSnippets} 條片段 · {tagStats.length} 個 #OmniTag
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setOriginalBackup(SAMPLE_ARTICLE);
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

      {/* 1. 筆記軟體級大空間撰寫室（支援貼上自動排版列點・自動抓標題・AI擴寫/濃縮/翻譯・保留原文・全螢幕沉浸模式） */}
      <div className="citadel-panel space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[var(--gold-dark)]">
            ✍️ 萬能筆記撰寫工作站
          </span>
          <span className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">+40 XP · +25 精靈共鳴</span>
        </div>

        <OmniWritingStudio
          mode="note"
          title={draftTitle}
          onTitleChange={setDraftTitle}
          content={rawArticle}
          onContentChange={setRawArticle}
          originalText={originalBackup}
          onOriginalTextChange={setOriginalBackup}
          onAutoSuggestedTags={(tags) => setDraftTags((prev) => Array.from(new Set([...prev, ...tags])))}
          aiArtifactEquipped={aiWriterUnlocked}
          onOpenModuleEquip={onOpenModuleEquip}
          disabled={isLayoutLocked}
          titlePlaceholder="筆記標題（貼上文章時 AI 自動抓取標題，或自行命名）"
          placeholder="在此自由撰寫長文或直接貼上段落文章——裝備【OM01-012 創世鵝毛筆】並開啟 AI 助寫時，貼上即自動優化排版列點、抓取標題並安全備份原文…"
          saveLabel="💾 直接收入萬能智庫 (+40 XP · +2 INT)"
          onSave={handleDirectSaveStudio}
          onShowToast={onShowToast}
        />

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={isLayoutLocked || compiling || !rawArticle.trim()}
            onClick={() => void handleCompile()}
            className="citadel-btn-accent !py-2 !text-[11px] disabled:opacity-40"
          >
            {compiling ? '✨ 拆解解析中…' : '🧩 拆解為知識片段＆標籤'}
          </button>
          <button
            type="button"
            disabled={isLayoutLocked || (!rawArticle.trim() && !draftTitle.trim())}
            onClick={handleDirectSaveStudio}
            className="citadel-btn-primary !py-2 !text-[11px] disabled:opacity-40"
          >
            💾 直接收入萬能智庫
          </button>
        </div>

        {/* AI 編撰結果預覽與微調 */}
        {draft && (
          <div className="pt-2 border-t border-[var(--border-line)] space-y-2">
            <div className="flex items-center justify-between text-[10px] citadel-sans font-bold text-[var(--accent-dark)]">
              <span>✦ 知識片段與標籤微調（確認後收入智庫）</span>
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

      {/* 2. OA萬代千化知身（OAAK）代主通典（第二大腦 RAG 對話 × 副化身複核閉環） */}
      <div className="citadel-panel space-y-2 border-[var(--gold)]" data-testid="knowledge-clone-panel">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[var(--gold-dark)]">🧬 OA萬代千化知身（OAAK）</span>
          <div className="flex items-center gap-2">
            {cloneHistory.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCloneHistory([]);
                  saveCloneHistory([]);
                  setCloneAnswer(null);
                  setLastCloneQuestion('');
                }}
                className="text-[9.5px] citadel-sans text-[var(--ink-muted)] hover:text-[var(--danger)] underline"
              >
                清除脈絡（{cloneHistory.length} 輪）
              </button>
            )}
            <span className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">自動檢索智庫引述</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-1" data-testid="knowledge-avatar-selector">
          {KNOWLEDGE_AVATAR_FACETS.map((facet) => {
            const active = cloneAvatar === facet.id;
            return (
              <button
                key={facet.id}
                type="button"
                onClick={() => {
                  setCloneAvatar(facet.id);
                  try {
                    window.localStorage?.setItem(CLONE_AVATAR_STORAGE_KEY, facet.id);
                  } catch {
                    // ignore
                  }
                }}
                className={`text-[9.5px] citadel-sans px-2 py-0.5 rounded-full border transition cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-white border-[var(--accent-dark)] font-bold'
                    : 'bg-[#fffdf7] text-[var(--ink-muted)] border-[var(--border-line)] hover:border-[var(--accent)]'
                }`}
                title={facet.directive}
                data-testid={`knowledge-avatar-${facet.id}`}
              >
                {facet.name}
              </button>
            );
          })}
          <select
            value={secondaryAvatar}
            onChange={(e) => setSecondaryAvatar((e.target.value as KnowledgeAvatarFacetId | '') || '')}
            aria-label="副化身複核"
            className="text-[9.5px] citadel-sans px-1.5 py-0.5 rounded-full border border-[var(--border-line)] bg-[#fffdf7] text-[var(--ink-muted)]"
            data-testid="knowledge-secondary-avatar"
          >
            <option value="">副核：無</option>
            {KNOWLEDGE_AVATAR_FACETS.filter((f) => f.id !== cloneAvatar).map((f) => (
              <option key={f.id} value={f.id}>
                副核：{f.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-1.5">
          <input
            type="text"
            value={cloneQuery}
            onChange={(e) => setCloneQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void handleAskClone()}
            placeholder="問問你的知識分身：我智庫裡關於第二大腦與複利的重點是什麼？"
            className="citadel-input !py-1.5 !text-xs"
            data-testid="knowledge-clone-input"
          />
          <button
            type="button"
            disabled={cloneThinking || !cloneQuery.trim()}
            onClick={() => void handleAskClone()}
            className="citadel-btn-accent shrink-0 disabled:opacity-40"
            data-testid="knowledge-clone-submit"
          >
            {cloneThinking ? '檢索中…' : '詢問分身'}
          </button>
        </div>

        <div className="flex flex-wrap gap-1" data-testid="knowledge-clone-quick-prompts">
          {cloneQuickPrompts.map((qp, idx) => (
            <button
              key={qp}
              type="button"
              disabled={cloneThinking}
              onClick={() => void handleAskClone(qp)}
              className="text-[9.5px] citadel-sans px-2 py-0.5 rounded-full border border-[var(--border-line)] bg-[#fffdf7] text-[var(--ink-muted)] hover:border-[var(--gold-dark)] hover:text-[var(--gold-dark)] disabled:opacity-40"
              data-testid={`knowledge-clone-chip-${idx}`}
            >
              💡 {qp}
            </button>
          ))}
        </div>

        {cloneAnswer && (
          <div
            className="rounded-lg bg-[rgba(236,226,204,0.5)] border border-[var(--gold)] p-2.5 space-y-2"
            data-testid="knowledge-clone-answer"
          >
            <div className="flex justify-between text-[10px] citadel-sans font-bold text-[var(--accent-dark)]">
              <span>
                🧬 OAAK{cloneAnswer.avatarName ? ` · 【${cloneAnswer.avatarName}】` : ''}
                {cloneAnswer.reviewAvatarName ? `（副核:${cloneAnswer.reviewAvatarName}）` : ''}
                {lastCloneQuestion ? ` · ${lastCloneQuestion.slice(0, 14)}` : ''}
              </span>
              <span>{cloneAnswer.source === 'workers-ai-rag' ? 'Workers AI + 第二大腦 RAG' : '第二大腦語意檢索'}</span>
            </div>
            <p className="text-xs citadel-sans text-[var(--ink)] whitespace-pre-line leading-relaxed">
              {cloneAnswer.answer}
            </p>
            {cloneAnswer.reviewNote && (
              <p
                className="text-[10.5px] citadel-sans text-[var(--ink-muted)] bg-[rgba(255,255,255,0.55)] border border-dashed border-[var(--border-line)] rounded px-2 py-1"
                data-testid="knowledge-clone-review-note"
              >
                {cloneAnswer.reviewNote}
              </p>
            )}
            {cloneAnswer.citations.length > 0 ? (
              <div className="pt-1 border-t border-[var(--border-line)] flex flex-wrap gap-1">
                {cloneAnswer.citations.map((c, idx) => (
                  <span
                    key={`${c.title}-${idx}`}
                    className="text-[9.5px] citadel-sans px-1.5 py-0.5 rounded bg-[#fffdf7] border border-[var(--border-line)] text-[var(--gold-dark)]"
                    title={c.excerpt}
                  >
                    📎 {c.title}
                    {typeof c.similarity === 'number' ? ` (${Math.round(c.similarity * 100)}%)` : ''}
                  </span>
                ))}
              </div>
            ) : (
              <div className="pt-1 border-t border-[var(--border-line)]">
                <button
                  type="button"
                  onClick={() => {
                    const topic = lastCloneQuestion || '新主題知識筆記';
                    setDraftTitle(topic.slice(0, 40));
                    setRawArticle(`# ${topic}\n\n${cloneAnswer.answer}\n`);
                    onShowToast('💡 已為知識缺口建立筆記草稿，補充後收入第二大腦！');
                  }}
                  className="text-[10px] citadel-sans px-2 py-1 rounded border border-dashed border-[var(--gold-dark)] text-[var(--gold-dark)] bg-[#fffdf7] hover:bg-[rgba(245,158,11,0.08)]"
                  data-testid="knowledge-clone-fill-gap"
                >
                  💡 智庫尚無此主題筆記 — 點擊以提問建立草稿並補入大腦
                </button>
              </div>
            )}
            <div className="pt-1.5 border-t border-[var(--border-line)] flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={handleSaveCloneInsightAsNote}
                className="text-[10px] citadel-sans px-2 py-1 rounded border border-[var(--accent)] text-[var(--accent-dark)] bg-[#fffdf7] hover:bg-[rgba(16,185,129,0.08)]"
                data-testid="knowledge-clone-save-note"
              >
                💾 沉澱為萬能筆記
              </button>
              <button
                type="button"
                onClick={() =>
                  onSnippetToQuest(
                    cloneAnswer.answer.slice(0, 120),
                    lastCloneQuestion || '知識分身洞察'
                  )
                }
                className="text-[10px] citadel-sans px-2 py-1 rounded border border-[var(--gold)] text-[var(--gold-dark)] bg-[#fffdf7] hover:bg-[rgba(245,158,11,0.08)]"
                data-testid="knowledge-clone-to-quest"
              >
                ⚡ 轉為行動任務
              </button>
              {onAskOmniGennie && (
                <button
                  type="button"
                  onClick={() =>
                    onAskOmniGennie(
                      `延續萬能知識分身的回答深入規劃行動：\n問題：${lastCloneQuestion || '第二大腦查詢'}\n摘要：${cloneAnswer.answer.slice(0, 300)}`
                    )
                  }
                  className="text-[10px] citadel-sans px-2 py-1 rounded border border-[var(--border-line)] text-[var(--ink)] bg-[#fffdf7] hover:border-[var(--accent)]"
                  data-testid="knowledge-clone-to-gennie"
                >
                  ✨ 交給 OmniGennie 深化
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1 pt-1">
              <span className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">追問：</span>
              {['拆解成 3 個可執行步驟', '還有哪些盲點或風險？'].map((followUp) => (
                <button
                  key={followUp}
                  type="button"
                  disabled={cloneThinking}
                  onClick={() => void handleAskClone(followUp)}
                  className="text-[9.5px] citadel-sans px-1.5 py-0.5 rounded border border-[var(--border-line)] bg-[#fffdf7] text-[var(--accent-dark)] hover:border-[var(--accent)] disabled:opacity-40"
                >
                  ↪ {followUp}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. 萬能標籤 OmniTag 雲端篩選與智庫列表 */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="citadel-divider-title !my-1">🏷️ 萬能智庫筆記（{filteredNotes.length}）</div>
          <div className="flex items-center gap-1.5">
            {state.omniNotes.length > 0 && (
              <button
                type="button"
                disabled={syncingVectors}
                onClick={() => void handleSyncAllVectors()}
                className="text-[10px] citadel-sans px-2 py-1 rounded border border-[var(--border-line)] bg-[#fffdf7] text-[var(--accent-dark)] hover:border-[var(--accent)] disabled:opacity-40"
                data-testid="sync-omninotes-vector-btn"
              >
                {syncingVectors ? '同步中…' : '☁️ 同步向量'}
              </button>
            )}
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜尋標題/片段/標籤..."
              className="citadel-input !w-36 !py-1 !text-[11px]"
            />
          </div>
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
                <article key={note.id} className="citadel-panel no-break-inside space-y-2 border border-[#C0C9C3] ring-1 ring-inset ring-[#B8860B]/15">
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
