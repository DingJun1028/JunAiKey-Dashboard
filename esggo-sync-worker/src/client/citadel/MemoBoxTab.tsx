import { useMemo, useState } from 'react';
import {
  computeDaysDiffFromToday,
  createInitialLifeOsState,
} from '../lifeOsEngine';
import { getTodayKey, type RpgAppState } from '../rpgStore';
import { getSystemModuleArtifactByKey } from '../tcgRealityCatalog';
import { isSystemModuleActive } from '../tcgRealityEngine';
import { LongPressZoomCard } from './CardZoomLightbox';
import { SafeDeleteButton } from './OmniIcons';

type MemoSection = 'overview' | 'wishes' | 'anniversaries' | 'ideas';

interface MemoBoxTabProps {
  readonly state: RpgAppState;
  readonly isLayoutLocked: boolean;
  readonly onAddWish: (title: string, note?: string) => void;
  readonly onToggleWish: (id: string) => void;
  readonly onDeleteWish: (id: string) => void;
  readonly onAddAnniversary: (payload: {
    title: string;
    targetDate: string;
    kind: 'countdown' | 'since';
    emoji: string;
  }) => void;
  readonly onDeleteAnniversary: (id: string) => void;
  readonly onAddIdea: (title: string, detail: string) => void;
  readonly onCycleIdeaStatus: (id: string) => void;
  readonly onDeleteIdea: (id: string) => void;
  readonly onPromoteIdeaToQuest: (title: string, detail: string) => void;
  readonly onAddFolder: (name: string, color: string) => void;
  readonly onAddQuickMemo: (payload: { folderId: string | null; title: string; content: string }) => void;
  readonly onDeleteQuickMemo: (id: string) => void;
  readonly onJumpToReminders: () => void;
  readonly onOpenModuleEquip: () => void;
}

const FOLDER_COLORS = ['#4ade80', '#38bdf8', '#f59e0b', '#f472b6', '#a78bfa'] as const;

export function MemoBoxTab({
  state,
  isLayoutLocked,
  onAddWish,
  onToggleWish,
  onDeleteWish,
  onAddAnniversary,
  onDeleteAnniversary,
  onAddIdea,
  onCycleIdeaStatus,
  onDeleteIdea,
  onPromoteIdeaToQuest,
  onAddFolder,
  onAddQuickMemo,
  onDeleteQuickMemo,
  onJumpToReminders,
  onOpenModuleEquip,
}: MemoBoxTabProps) {
  const unlocked = isSystemModuleActive(state, 'memo_vault');
  const life = state.lifeOs ?? createInitialLifeOsState();
  const todayKey = getTodayKey();

  const [section, setSection] = useState<MemoSection>('overview');
  const [wishFilter, setWishFilter] = useState<'all' | 'open' | 'done'>('open');
  const [wishTitle, setWishTitle] = useState('');
  const [annTitle, setAnnTitle] = useState('');
  const [annDate, setAnnDate] = useState(todayKey);
  const [annKind, setAnnKind] = useState<'countdown' | 'since'>('countdown');
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaDetail, setIdeaDetail] = useState('');

  // 資料夾與快速備忘錄
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderColor, setNewFolderColor] = useState<string>(FOLDER_COLORS[0]);
  const [memoTitle, setMemoTitle] = useState('');
  const [memoContent, setMemoContent] = useState('');

  const activeRemindersCount = (state.reminders ?? []).filter((r) => !r.done).length;

  const filteredWishes = useMemo(() => {
    return life.wishes.filter((w) => {
      if (wishFilter === 'open') return !w.fulfilled;
      if (wishFilter === 'done') return w.fulfilled;
      return true;
    });
  }, [life.wishes, wishFilter]);

  const filteredMemos = useMemo(
    () =>
      selectedFolderId
        ? life.quickMemos.filter((m) => m.folderId === selectedFolderId)
        : life.quickMemos,
    [life.quickMemos, selectedFolderId]
  );

  if (!unlocked) {
    const def = getSystemModuleArtifactByKey('memo_vault');
    const owned = def ? (state.collection[def.collectionId] ?? 0) > 0 : false;
    return (
      <div className="citadel-fade citadel-panel border-2 border-dashed border-[var(--gold-dark)] bg-gradient-to-b from-[#fffdf7] to-[#f4ead4] p-4 text-center space-y-3">
        <div className="text-[10px] citadel-sans font-bold tracking-[2px] text-[var(--accent-dark)]">
          MEMO ARK ARTIFACT · 記憶方舟盒未裝備
        </div>
        {def && (
          <LongPressZoomCard
            card={{
              code: def.id,
              name: def.name,
              subtitle: def.slotLabel,
              rarity: def.rarity,
              glyph: def.glyph,
              effectTitle: def.systemEffectTitle,
              effectDesc: def.systemEffectDesc,
              flavorText: def.flavorText,
              ownedLabel: owned ? '✓ 已擁有（目前拔除）' : `未解鎖（✦ ${def.unlockCostShards}）`,
            }}
            className="mx-auto max-w-[260px] rounded-2xl border-2 border-[var(--gold)] bg-[#fffef9] p-3 shadow-sm cursor-pointer"
          >
            <div className="text-3xl">{def.glyph}</div>
            <div className="text-sm font-bold text-[#2a241c] mt-1">{def.name}</div>
            <div className="text-[10px] citadel-sans text-[var(--gold-dark)] mt-0.5">
              {def.id} · {def.rarity}（長按放大看卡面）
            </div>
          </LongPressZoomCard>
        )}
        <p className="text-xs citadel-sans text-[var(--ink-muted)] leading-relaxed">
          「心願清單・紀念時刻・奇思妙想・彩色資料夾備忘錄」由系統神具 <strong>【OM01-018 記憶方舟盒】</strong> 提供。
        </p>
        <button type="button" onClick={onOpenModuleEquip} className="citadel-btn-primary !py-2 !text-xs">
          {owned ? '🗂️ 立即裝回【OM01-018 記憶方舟盒】' : '⚔️ 前往神器模組插槽解鎖'}
        </button>
      </div>
    );
  }

  return (
    <div className="citadel-fade space-y-3">
      {/* 2×2 精選備忘卡：心願 / 紀念時刻 / 奇思妙想 / 提醒事項 */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setSection(section === 'wishes' ? 'overview' : 'wishes')}
          className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
            section === 'wishes'
              ? 'border-2 border-[#00829c] bg-[#e6f7fa]'
              : 'border-[var(--border-line)] bg-[#fffef9] hover:border-[var(--gold)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="w-8 h-8 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center text-base">
              💙
            </span>
            <span className="text-xl font-bold text-[#2a241c] tabular-nums">{life.wishes.length}</span>
          </div>
          <div className="text-xs font-bold text-[#2a241c] mt-2">心願清單</div>
          <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">圓夢 +50 XP · +1 星輝</div>
        </button>

        <button
          type="button"
          onClick={() => setSection(section === 'anniversaries' ? 'overview' : 'anniversaries')}
          className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
            section === 'anniversaries'
              ? 'border-2 border-[#00829c] bg-[#e6f7fa]'
              : 'border-[var(--border-line)] bg-[#fffef9] hover:border-[var(--gold)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-base">
              📎
            </span>
            <span className="text-xl font-bold text-[#2a241c] tabular-nums">{life.anniversaries.length}</span>
          </div>
          <div className="text-xs font-bold text-[#2a241c] mt-2">紀念時刻</div>
          <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">倒數＆重要日累計</div>
        </button>

        <button
          type="button"
          onClick={() => setSection(section === 'ideas' ? 'overview' : 'ideas')}
          className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
            section === 'ideas'
              ? 'border-2 border-[#00829c] bg-[#e6f7fa]'
              : 'border-[var(--border-line)] bg-[#fffef9] hover:border-[var(--gold)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="w-8 h-8 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center text-base">
              ✨
            </span>
            <span className="text-xl font-bold text-[#2a241c] tabular-nums">{life.ideas.length}</span>
          </div>
          <div className="text-xs font-bold text-[#2a241c] mt-2">奇思妙想</div>
          <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">靈感追蹤・轉四象限</div>
        </button>

        <button
          type="button"
          onClick={onJumpToReminders}
          className="rounded-2xl border border-[var(--border-line)] bg-[#fffef9] hover:border-rose-400 p-3 text-left transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="w-8 h-8 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center text-base">
              🔔
            </span>
            <span className="text-xl font-bold text-[#2a241c] tabular-nums">{activeRemindersCount}</span>
          </div>
          <div className="text-xs font-bold text-[#2a241c] mt-2">提醒事項</div>
          <div className="text-[9.5px] citadel-sans text-rose-700">點擊開啟智慧鬧鐘 ›</div>
        </button>
      </div>

      {/* 子面板 A：心願清單 */}
      {section === 'wishes' && (
        <div className="citadel-panel space-y-2 border-[var(--accent)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--gold-dark)]">💙 心願清單</span>
            <div className="flex gap-1">
              {(
                [
                  { id: 'all', l: '所有' },
                  { id: 'open', l: '未實現' },
                  { id: 'done', l: '已實現' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setWishFilter(f.id)}
                  className={`px-2 py-0.5 rounded-full text-[10px] citadel-sans font-bold cursor-pointer ${
                    wishFilter === f.id
                      ? 'bg-[#006f85] text-white'
                      : 'bg-white text-[var(--ink-muted)] border border-[var(--border-line)]'
                  }`}
                >
                  {f.l}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-1.5">
            <input
              type="text"
              value={wishTitle}
              onChange={(e) => setWishTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && wishTitle.trim()) {
                  onAddWish(wishTitle);
                  setWishTitle('');
                }
              }}
              placeholder="＋ 創建新的心願（如：可以不為錢苦惱、環遊日本）…"
              className="citadel-input flex-1 !py-1.5 !text-xs"
            />
            <button
              type="button"
              disabled={!wishTitle.trim()}
              onClick={() => {
                onAddWish(wishTitle);
                setWishTitle('');
              }}
              className="citadel-btn-accent !px-3 !py-1.5 !text-xs shrink-0 disabled:opacity-40"
            >
              許願
            </button>
          </div>

          <div className="space-y-1.5">
            {filteredWishes.length === 0 ? (
              <div className="text-[11px] citadel-sans text-[var(--ink-muted)] text-center py-2">
                此分類尚無心願，寫下你的第一個夢想吧！
              </div>
            ) : (
              filteredWishes.map((w) => {
                const daysPassed = Math.max(0, -computeDaysDiffFromToday(w.createdDate, todayKey));
                return (
                  <div
                    key={w.id}
                    className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${
                      w.fulfilled
                        ? 'border-emerald-400 bg-emerald-50/60'
                        : 'border-[var(--border-line)] bg-[#fffef9]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className={`text-xs font-bold ${w.fulfilled ? 'line-through text-emerald-800' : 'text-[#2a241c]'}`}>
                        {w.fulfilled ? '🌟 ' : '💙 '}
                        {w.title}
                      </div>
                      <div className="text-[10px] citadel-sans text-[var(--ink-muted)]">
                        創建於 {w.createdDate} ·{' '}
                        <span className="text-[var(--accent-dark)] font-bold">
                          {w.fulfilled ? `已於 ${w.fulfilledDate} 圓夢` : `已過去 ${daysPassed} 天`}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleWish(w.id)}
                        className="px-2 py-1 rounded-lg bg-[#006f85] text-white text-[10px] citadel-sans font-bold cursor-pointer"
                      >
                        {w.fulfilled ? '已圓夢' : '✨ 圓夢'}
                      </button>
                      {!isLayoutLocked && <SafeDeleteButton onConfirm={() => onDeleteWish(w.id)} />}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 子面板 B：紀念時刻 */}
      {section === 'anniversaries' && (
        <div className="citadel-panel space-y-2 border-[var(--accent)]">
          <div className="text-xs font-bold text-[var(--gold-dark)]">📎 紀念時刻（倒數 / 累計天數）</div>
          <div className="flex gap-1.5 flex-wrap">
            <input
              type="text"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="紀念日或重要里程碑…"
              className="citadel-input flex-1 min-w-[130px] !py-1.5 !text-xs"
            />
            <input
              type="date"
              value={annDate}
              onChange={(e) => setAnnDate(e.target.value)}
              className="citadel-input !w-auto !py-1.5 !text-xs"
            />
            <select
              value={annKind}
              onChange={(e) => setAnnKind(e.target.value as 'countdown' | 'since')}
              className="citadel-input !w-20 !py-1.5 !text-xs"
            >
              <option value="countdown">倒數</option>
              <option value="since">累計</option>
            </select>
            <button
              type="button"
              disabled={!annTitle.trim()}
              onClick={() => {
                onAddAnniversary({
                  title: annTitle,
                  targetDate: annDate,
                  kind: annKind,
                  emoji: annKind === 'countdown' ? '⏳' : '🎉',
                });
                setAnnTitle('');
              }}
              className="citadel-btn-accent !px-3 !py-1.5 !text-xs disabled:opacity-40"
            >
              ＋
            </button>
          </div>
          <div className="space-y-1.5">
            {life.anniversaries.map((a) => {
              const diff = computeDaysDiffFromToday(a.targetDate, todayKey);
              const badge =
                diff === 0
                  ? '🎊 就是今天！'
                  : diff > 0
                    ? `還有 ${diff} 天`
                    : `已過去 ${Math.abs(diff)} 天`;
              return (
                <div
                  key={a.id}
                  className="rounded-xl border border-[var(--border-line)] bg-[#fffef9] px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold text-[#2a241c]">
                      {a.emoji} {a.title}
                    </div>
                    <div className="text-[10px] citadel-sans text-[var(--ink-muted)]">{a.targetDate}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-400 text-[10.5px] citadel-sans font-bold text-amber-900">
                      {badge}
                    </span>
                    {!isLayoutLocked && <SafeDeleteButton onConfirm={() => onDeleteAnniversary(a.id)} />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 子面板 C：奇思妙想 */}
      {section === 'ideas' && (
        <div className="citadel-panel space-y-2 border-[var(--accent)]">
          <div className="text-xs font-bold text-[var(--gold-dark)]">✨ 奇思妙想（靈感實現追蹤）</div>
          <input
            type="text"
            value={ideaTitle}
            onChange={(e) => setIdeaTitle(e.target.value)}
            placeholder="閃過腦海的奇思妙想標題…"
            className="citadel-input !py-1.5 !text-xs"
          />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={ideaDetail}
              onChange={(e) => setIdeaDetail(e.target.value)}
              placeholder="補充一句可行性或靈感細節（選填）"
              className="citadel-input flex-1 !py-1.5 !text-xs"
            />
            <button
              type="button"
              disabled={!ideaTitle.trim()}
              onClick={() => {
                onAddIdea(ideaTitle, ideaDetail);
                setIdeaTitle('');
                setIdeaDetail('');
              }}
              className="citadel-btn-accent !px-3 !py-1.5 !text-xs disabled:opacity-40"
            >
              收入靈感
            </button>
          </div>
          <div className="space-y-1.5">
            {life.ideas.map((idea) => (
              <div
                key={idea.id}
                className="rounded-xl border border-[var(--border-line)] bg-[#fffef9] px-3 py-2 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#2a241c]">{idea.title}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onCycleIdeaStatus(idea.id)}
                      className="px-2 py-0.5 rounded-full border border-violet-400 bg-violet-50 text-[10px] citadel-sans font-bold text-violet-900 cursor-pointer"
                    >
                      {idea.status === 'spark' ? '💡 萌芽' : idea.status === 'building' ? '🛠️ 實踐中' : '🌟 已實現'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onPromoteIdeaToQuest(idea.title, idea.detail)}
                      className="px-1.5 py-0.5 rounded border border-[var(--gold-dark)] bg-[#fff7df] text-[10px] citadel-sans font-bold text-[#8f6b28] cursor-pointer"
                      title="將此想法推入 2×2 四象限任務板開打"
                    >
                      ⚔️ 轉任務
                    </button>
                    {!isLayoutLocked && <SafeDeleteButton onConfirm={() => onDeleteIdea(idea.id)} />}
                  </div>
                </div>
                {idea.detail && (
                  <p className="text-[11px] citadel-sans text-[var(--ink-muted)]">{idea.detail}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 備忘錄彩色資料夾 ＋ 卡片清單 */}
      <div className="citadel-panel space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[var(--gold-dark)]">📁 備忘錄與彩色資料夾</span>
          {selectedFolderId && (
            <button
              type="button"
              onClick={() => setSelectedFolderId(null)}
              className="text-[10px] citadel-sans font-bold text-[var(--accent-dark)] cursor-pointer"
            >
              顯示全部 ({life.quickMemos.length})
            </button>
          )}
        </div>

        {/* 彩色資料夾條 */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {life.memoFolders.map((f) => {
            const cnt = life.quickMemos.filter((m) => m.folderId === f.id).length;
            const active = selectedFolderId === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedFolderId(active ? null : f.id)}
                className={`rounded-xl px-3 py-2 text-left shrink-0 border-2 transition cursor-pointer ${
                  active ? 'border-[#2a241c] shadow' : 'border-transparent opacity-90'
                }`}
                style={{ backgroundColor: f.color }}
              >
                <div className="text-xs font-bold text-[#152018]">{f.name}</div>
                <div className="text-[9.5px] citadel-sans text-[#152018]/80">📄 {cnt} 則</div>
              </button>
            );
          })}
        </div>

        {/* 新建彩色資料夾 */}
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="新建資料夾名稱…"
            className="citadel-input flex-1 !py-1 !text-xs"
          />
          <div className="flex gap-1">
            {FOLDER_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setNewFolderColor(c)}
                className={`w-5 h-5 rounded-full cursor-pointer border ${
                  newFolderColor === c ? 'border-[#2a241c] scale-110' : 'border-white'
                }`}
                style={{ backgroundColor: c }}
                aria-label={`資料夾顏色 ${c}`}
              />
            ))}
          </div>
          <button
            type="button"
            disabled={!newFolderName.trim()}
            onClick={() => {
              onAddFolder(newFolderName, newFolderColor);
              setNewFolderName('');
            }}
            className="px-2 py-1 rounded-lg bg-[#2a241c] text-[#ebd49a] text-[10.5px] citadel-sans font-bold cursor-pointer disabled:opacity-40"
          >
            ＋夾
          </button>
        </div>

        {/* 新增快速備忘卡片 */}
        <div className="pt-1.5 border-t border-[var(--border-line)] space-y-1.5">
          <input
            type="text"
            value={memoTitle}
            onChange={(e) => setMemoTitle(e.target.value)}
            placeholder="快速備忘標題（如：報到資訊、購物清單）…"
            className="citadel-input !py-1.5 !text-xs"
          />
          <textarea
            rows={2}
            value={memoContent}
            onChange={(e) => setMemoContent(e.target.value)}
            placeholder="輸入備忘細節…"
            className="citadel-textarea !text-xs"
          />
          <button
            type="button"
            disabled={!memoTitle.trim() && !memoContent.trim()}
            onClick={() => {
              onAddQuickMemo({
                folderId: selectedFolderId ?? life.memoFolders[0]?.id ?? null,
                title: memoTitle,
                content: memoContent,
              });
              setMemoTitle('');
              setMemoContent('');
            }}
            className="citadel-btn-primary !py-1.5 !text-xs disabled:opacity-40"
          >
            ＋ 新增備忘卡片 (+10 XP)
          </button>
        </div>

        {filteredMemos.length > 0 && (
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            {filteredMemos.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-[var(--border-line)] bg-[#fffef9] p-2.5 flex flex-col justify-between gap-1.5"
              >
                <div>
                  <div className="text-xs font-bold text-[#2a241c] leading-snug break-words">{m.title}</div>
                  {m.content && (
                    <p className="text-[10.5px] citadel-sans text-[var(--ink-muted)] mt-1 leading-relaxed break-words whitespace-pre-line">
                      {m.content}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between text-[9.5px] citadel-sans text-[var(--ink-muted)] pt-1 border-t border-[var(--border-line)]/60">
                  <span>{m.updatedAt}</span>
                  {!isLayoutLocked && <SafeDeleteButton onConfirm={() => onDeleteQuickMemo(m.id)} />}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
