import { useEffect, useState } from 'react';
import { CHRONICLE_ENVIRONMENTS, type OmniElementId } from '../rpgCatalog';
import { resolveWorldview, type RpgAppState } from '../rpgStore';
import { OmniNoteTab } from './OmniNoteTab';
import { SafeDeleteButton } from './OmniIcons';

export type ChronicleSubTab = 'omninote' | 'chronicle';

interface ChronicleTabProps {
  readonly state: RpgAppState;
  readonly initialSubTab?: ChronicleSubTab;
  readonly isLayoutLocked: boolean;
  readonly onOpenSeals: () => void;
  readonly onSaveChronicle: (payload: {
    env: string;
    highlight: string;
    lesson: string;
    release: string;
  }) => void;
  readonly onDeleteChronicle: (id: string) => void;
  readonly onSaveOmniNote: (draft: {
    title: string;
    summary: string;
    snippets: string[];
    rawText: string;
    tags: string[];
    elementId: OmniElementId;
  }) => void;
  readonly onAddNoteTag: (noteId: string, tag: string) => void;
  readonly onRemoveNoteTag: (noteId: string, tag: string) => void;
  readonly onDeleteNote: (noteId: string) => void;
  readonly onSnippetToQuest: (snippet: string, noteTitle: string) => void;
  readonly onSnippetToCard: (snippet: string, elementId: OmniElementId) => void;
  readonly onCloneQueried: () => void;
  readonly onShowToast: (msg: string) => void;
}

export function ChronicleTab({
  state,
  initialSubTab = 'omninote',
  isLayoutLocked,
  onOpenSeals,
  onSaveChronicle,
  onDeleteChronicle,
  onSaveOmniNote,
  onAddNoteTag,
  onRemoveNoteTag,
  onDeleteNote,
  onSnippetToQuest,
  onSnippetToCard,
  onCloneQueried,
  onShowToast,
}: ChronicleTabProps) {
  const wv = resolveWorldview(state);
  const [subTab, setSubTab] = useState<ChronicleSubTab>(initialSubTab);
  const [env, setEnv] = useState<string>(CHRONICLE_ENVIRONMENTS[0].full);
  const [highlight, setHighlight] = useState('');
  const [lesson, setLesson] = useState('');
  const [release, setRelease] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const handleSubmit = () => {
    onSaveChronicle({ env, highlight, lesson, release });
    if (highlight.trim() || lesson.trim()) {
      setHighlight('');
      setLesson('');
      setRelease('');
    }
  };

  const filtered = state.chronicles.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.highlight.toLowerCase().includes(q) ||
      c.lesson.toLowerCase().includes(q) ||
      c.release.toLowerCase().includes(q) ||
      c.env.toLowerCase().includes(q)
    );
  });

  const archiveLv = state.buildings['star-archive'] ?? 0;
  const xpReward = 30 + archiveLv * 5;

  return (
    <div className="citadel-fade space-y-2.5">
      {/* 雙子分頁：萬能筆記 OmniNote（第二大腦智庫） / 主堡日誌（記憶琥珀） */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setSubTab('omninote')}
          className={`citadel-tab-btn ${subTab === 'omninote' ? 'active' : ''}`}
        >
          🧠 萬能筆記 ({state.omniNotes.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('chronicle')}
          className={`citadel-tab-btn ${subTab === 'chronicle' ? 'active' : ''}`}
        >
          ✒ {wv.vocab.chronicle} ({state.chronicles.length})
        </button>
      </div>

      {subTab === 'omninote' ? (
        <OmniNoteTab
          state={state}
          isLayoutLocked={isLayoutLocked}
          onSaveOmniNote={onSaveOmniNote}
          onAddTag={onAddNoteTag}
          onRemoveTag={onRemoveNoteTag}
          onDeleteNote={onDeleteNote}
          onSnippetToQuest={onSnippetToQuest}
          onSnippetToCard={onSnippetToCard}
          onCloneQueried={onCloneQueried}
          onShowToast={onShowToast}
        />
      ) : (
        <div className="space-y-2.5">
          {/* 當日戰場環境 */}
          <div>
            <label className="flex justify-between items-center text-xs font-bold text-[var(--gold-dark)] mb-1">
              <span>當日戰場環境</span>
              <span className="text-[9px] font-normal text-[var(--ink-muted)] tracking-wider">ENVIRONMENT</span>
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {CHRONICLE_ENVIRONMENTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setEnv(item.full)}
                  className={`citadel-env-btn ${env === item.full ? 'active' : ''}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* 日誌權限章戳 */}
          <div>
            <label className="flex justify-between items-center text-xs font-bold text-[var(--gold-dark)] mb-1">
              <span>日誌權限章戳</span>
              <span className="text-[9px] font-normal text-[var(--ink-muted)] tracking-wider">SEAL</span>
            </label>
            <button
              type="button"
              onClick={onOpenSeals}
              className="w-full flex items-center gap-3 text-left rounded-[10px] border-[1.5px] border-[var(--gold)] bg-gradient-to-br from-[rgba(255,253,248,0.95)] to-[rgba(236,226,204,0.65)] px-3 py-2 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full border-2 border-[var(--gold-dark)] bg-[#fffdf7] flex items-center justify-center text-lg shrink-0">
                {state.seal.glyph}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-bold text-[var(--ink)] truncate">{state.seal.name}</div>
                <div className="text-[11px] citadel-sans text-[var(--ink-muted)]">點擊切換 48 枚雙環印記 ›</div>
              </div>
            </button>
          </div>

          <div>
            <label className="flex justify-between items-center text-xs font-bold text-[var(--gold-dark)] mb-1">
              <span>1. 今日關鍵送達</span>
              <span className="text-[9px] font-normal text-[var(--ink-muted)] tracking-wider">HIGHLIGHT</span>
            </label>
            <input
              type="text"
              value={highlight}
              onChange={(e) => setHighlight(e.target.value)}
              placeholder="今天完成了什麼最值得紀錄的推進？"
              className="citadel-input"
            />
          </div>

          <div>
            <label className="flex justify-between items-center text-xs font-bold text-[var(--gold-dark)] mb-1">
              <span>2. 今日帶給你的洞察</span>
              <span className="text-[9px] font-normal text-[var(--ink-muted)] tracking-wider">WHAT TODAY TAUGHT YOU</span>
            </label>
            <textarea
              rows={2}
              value={lesson}
              onChange={(e) => setLesson(e.target.value)}
              placeholder="記錄一個學到的經驗、轉念或發現的盲點..."
              className="citadel-textarea"
            />
          </div>

          <div>
            <label className="flex justify-between items-center text-xs font-bold text-[var(--gold-dark)] mb-1">
              <span>3. 封緘留白（選填）</span>
              <span className="text-[9px] font-normal text-[var(--ink-muted)] tracking-wider">RELEASE</span>
            </label>
            <input
              type="text"
              value={release}
              onChange={(e) => setRelease(e.target.value)}
              placeholder="今天決定放下、不帶入明天的煩惱..."
              className="citadel-input"
            />
          </div>

          <button type="button" onClick={handleSubmit} className="citadel-btn-primary">
            SEAL CHRONICLE｜封存記憶琥珀 (+{xpReward} {wv.vocab.xp} · +15 {wv.vocab.shards})
          </button>

          {/* 回憶琥珀時間軸 */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="citadel-divider-title !my-2">回憶琥珀時間軸（{state.chronicles.length}）</div>
              {state.chronicles.length > 0 && (
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="搜尋記憶..."
                  className="citadel-input !w-32 !py-1 !text-[11px]"
                />
              )}
            </div>

            {filtered.length === 0 ? (
              <div className="citadel-panel text-center text-xs citadel-sans text-[var(--ink-muted)]">
                {state.chronicles.length === 0
                  ? '尚無日誌紀錄，寫下第一篇記憶琥珀吧。'
                  : '找不到符合關鍵字的記憶琥珀。'}
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map((entry) => (
                  <div key={entry.id} className="citadel-panel space-y-1">
                    <div className="flex justify-between items-center text-[10.5px] citadel-sans font-bold text-[var(--accent-dark)]">
                      <span>
                        {entry.sealGlyph} {entry.sealName} · {entry.env}
                      </span>
                      <div className="flex items-center gap-2">
                        <span>{entry.date}</span>
                        {!isLayoutLocked && (
                          <SafeDeleteButton onConfirm={() => onDeleteChronicle(entry.id)} />
                        )}
                      </div>
                    </div>
                    <div className="text-xs citadel-sans leading-relaxed space-y-0.5 text-[var(--ink)]">
                      {entry.highlight && (
                        <p>
                          <strong className="text-[var(--gold-dark)]">關鍵送達：</strong>
                          {entry.highlight}
                        </p>
                      )}
                      {entry.lesson && (
                        <p>
                          <strong className="text-[var(--gold-dark)]">戰場洞察：</strong>
                          {entry.lesson}
                        </p>
                      )}
                      {entry.release && (
                        <p>
                          <strong className="text-[var(--gold-dark)]">封緘留白：</strong>
                          {entry.release}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
