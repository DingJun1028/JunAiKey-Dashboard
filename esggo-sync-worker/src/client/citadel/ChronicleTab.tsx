import { useEffect, useState } from 'react';
import { CHRONICLE_ENVIRONMENTS, type OmniElementId } from '../rpgCatalog';
import { resolveWorldview, type RpgAppState } from '../rpgStore';
import { isSystemModuleActive } from '../tcgRealityEngine';
import { OmniNoteTab } from './OmniNoteTab';
import { DailyPlannerCalendarTab } from './DailyPlannerCalendarTab';
import { OmniWritingStudio } from './OmniWritingStudio';
import { SafeDeleteButton } from './OmniIcons';

export type ChronicleSubTab = 'daily' | 'omninote' | 'chronicle';

interface ChronicleTabProps {
  readonly state: RpgAppState;
  readonly initialSubTab?: ChronicleSubTab;
  readonly isLayoutLocked: boolean;
  readonly onOpenSeals: () => void;
  readonly onOpenModuleEquip: () => void;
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
  // 每日筆記 × 互動月曆 × 活動待辦 × 智慧提醒
  readonly onSaveDailyNote: (payload: {
    dateKey: string;
    title: string;
    content: string;
    originalText?: string;
    tags: readonly string[];
    mood?: string;
  }) => void;
  readonly onAddCalendarItem: (payload: {
    dateKey: string;
    kind: 'event' | 'todo';
    title: string;
    time?: string;
    quadrant?: 'q1' | 'q2' | 'q3' | 'q4';
  }) => void;
  readonly onToggleCalendarItem: (itemId: string) => void;
  readonly onDeleteCalendarItem: (itemId: string) => void;
  readonly onPromoteCalendarToQuest: (itemId: string) => void;
  readonly onAddReminder: (payload: {
    title: string;
    dateKey: string;
    time: string;
    repeat: 'none' | 'daily' | 'weekly';
  }) => void;
  readonly onToggleReminderDone: (reminderId: string) => void;
  readonly onSnoozeReminder: (reminderId: string, minutes?: number) => void;
  readonly onDeleteReminder: (reminderId: string) => void;
  readonly onShowToast: (msg: string) => void;
}

export function ChronicleTab({
  state,
  initialSubTab = 'daily',
  isLayoutLocked,
  onOpenSeals,
  onOpenModuleEquip,
  onSaveChronicle,
  onDeleteChronicle,
  onSaveOmniNote,
  onAddNoteTag,
  onRemoveNoteTag,
  onDeleteNote,
  onSnippetToQuest,
  onSnippetToCard,
  onCloneQueried,
  onSaveDailyNote,
  onAddCalendarItem,
  onToggleCalendarItem,
  onDeleteCalendarItem,
  onPromoteCalendarToQuest,
  onAddReminder,
  onToggleReminderDone,
  onSnoozeReminder,
  onDeleteReminder,
  onShowToast,
}: ChronicleTabProps) {
  const wv = resolveWorldview(state);
  const aiWriterUnlocked = isSystemModuleActive(state, 'ai_writer');
  const calendarUnlocked = isSystemModuleActive(state, 'daily_calendar');

  const [subTab, setSubTab] = useState<ChronicleSubTab>(initialSubTab);
  const [env, setEnv] = useState<string>(CHRONICLE_ENVIRONMENTS[0].full);
  const [highlight, setHighlight] = useState('');
  const [lesson, setLesson] = useState('');
  const [lessonOriginal, setLessonOriginal] = useState('');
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
      setLessonOriginal('');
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
  const dailyCount = Object.keys(state.dailyNotes ?? {}).length;
  const activeRemindersCount = (state.reminders ?? []).filter((r) => !r.done).length;

  return (
    <div className="citadel-fade space-y-2.5">
      {/* 三合一子分頁：📅 每日＆日曆 / 🧠 萬能筆記 / ✒ 主堡日誌 */}
      <div className="grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => setSubTab('daily')}
          className={`citadel-tab-btn !text-[11px] !px-1.5 ${subTab === 'daily' ? 'active' : ''}`}
        >
          {calendarUnlocked ? '📅' : '🔒'} 每日日曆
          {activeRemindersCount > 0 ? ` (${activeRemindersCount}🔔)` : dailyCount > 0 ? ` (${dailyCount})` : ''}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('omninote')}
          className={`citadel-tab-btn !text-[11px] !px-1.5 ${subTab === 'omninote' ? 'active' : ''}`}
        >
          🧠 萬能筆記 ({state.omniNotes.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('chronicle')}
          className={`citadel-tab-btn !text-[11px] !px-1.5 ${subTab === 'chronicle' ? 'active' : ''}`}
        >
          ✒ {wv.vocab.chronicle} ({state.chronicles.length})
        </button>
      </div>

      {subTab === 'daily' ? (
        <DailyPlannerCalendarTab
          state={state}
          isLayoutLocked={isLayoutLocked}
          onSaveDailyNote={onSaveDailyNote}
          onPromoteDailyToOmniNote={onSaveOmniNote}
          onPromoteDailyToChronicle={onSaveChronicle}
          onAddCalendarItem={onAddCalendarItem}
          onToggleCalendarItem={onToggleCalendarItem}
          onDeleteCalendarItem={onDeleteCalendarItem}
          onPromoteCalendarToQuest={onPromoteCalendarToQuest}
          onAddReminder={onAddReminder}
          onToggleReminderDone={onToggleReminderDone}
          onSnoozeReminder={onSnoozeReminder}
          onDeleteReminder={onDeleteReminder}
          onOpenModuleEquip={onOpenModuleEquip}
          onShowToast={onShowToast}
        />
      ) : subTab === 'omninote' ? (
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
          onOpenModuleEquip={onOpenModuleEquip}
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

          {/* 筆記軟體級大空間主堡日記撰寫區（可展開全螢幕大畫布＋AI排版/擴寫/濃縮/翻譯/保留原文） */}
          <div className="citadel-panel space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--gold-dark)]">
                ✒ 主堡日記・大空間記憶琥珀撰寫室
              </span>
              <span className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">支援全螢幕撰寫</span>
            </div>

            <OmniWritingStudio
              mode="diary"
              title={highlight}
              onTitleChange={setHighlight}
              content={lesson}
              onContentChange={setLesson}
              originalText={lessonOriginal}
              onOriginalTextChange={setLessonOriginal}
              aiArtifactEquipped={aiWriterUnlocked}
              onOpenModuleEquip={onOpenModuleEquip}
              disabled={isLayoutLocked}
              titlePlaceholder="1. 今日關鍵送達／日記標題（貼上日記段落時 AI 可自動抓標題）"
              placeholder="2. 自由書寫今日洞察、感恩、轉念或長篇日記（可點右上「⛶ 大畫布」展開全螢幕沉浸書寫，貼上段落自動整理列點並保留原文）…"
              saveLabel={`SEAL CHRONICLE｜封存記憶琥珀 (+${xpReward} ${wv.vocab.xp})`}
              onSave={handleSubmit}
              onShowToast={onShowToast}
            />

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
          </div>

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
                    <div className="text-xs citadel-sans leading-relaxed space-y-1 text-[var(--ink)]">
                      {entry.highlight && (
                        <p>
                          <strong className="text-[var(--gold-dark)]">關鍵送達：</strong>
                          {entry.highlight}
                        </p>
                      )}
                      {entry.lesson && (
                        <p className="whitespace-pre-line">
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
