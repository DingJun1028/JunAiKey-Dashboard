import React, { useState, useEffect } from 'react';
import { Library, X, Search, Tag, Sparkles, User, ScanLine, Copy, Check, Zap } from 'lucide-react';
import { listSnippets, FRAMEWORK_OPTIONS } from '../contentLibrary';
import useModalDismiss from '../hooks/useModalDismiss';

const SOURCE_ICON = { ai_generated: Sparkles, user_input: User, ocr: ScanLine };
const SOURCE_LABEL = { ai_generated: 'AI生成', user_input: '人工輸入', ocr: 'OCR辨識' };

export default function ContentLibraryModal({ open, onClose, onInsert, currentChapterTitle }) {
  const [snippets, setSnippets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [framework, setFramework] = useState('');
  const [keyword, setKeyword] = useState('');
  const [scopeChapter, setScopeChapter] = useState(false);
  const [insertedId, setInsertedId] = useState(null);

  useModalDismiss(open, onClose);

  useEffect(() => {
    if (open) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, framework, scopeChapter]);

  const load = async () => {
    setLoading(true);
    const rows = await listSnippets({
      framework: framework || undefined,
      chapterTitle: scopeChapter ? currentChapterTitle : undefined,
    });
    setSnippets(rows);
    setLoading(false);
  };

  const filtered = keyword.trim()
    ? snippets.filter(s => s.content.includes(keyword) || s.sectionTitle?.includes(keyword) || (s.keywords || []).some(k => k.includes(keyword)))
    : snippets;

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="智慧內容庫"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md mx-3 bg-white rounded-3xl overflow-hidden animate-scale-in"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
      >
        <div className="px-4 pt-4 pb-3 border-b border-gray-100 flex items-center gap-2 bg-gradient-to-r from-primary/5 to-secondary/5">
          <Library size={18} className="text-primary" />
          <div className="flex-1">
            <h3 className="font-bold text-gray-800 text-sm">智慧內容庫</h3>
            <p className="text-[10px] text-gray-400">重複使用已標記段落 · 零額外算力消耗</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100">
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        <div className="px-4 py-3 space-y-2 border-b border-gray-50">
          <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2">
            <Search size={14} className="text-gray-400 flex-shrink-0" />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜尋段落內容或關鍵字…"
              className="flex-1 bg-transparent outline-none text-sm"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
            <button
              onClick={() => setFramework('')}
              className={`flex-shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-semibold ${!framework ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500'}`}
            >
              全部框架
            </button>
            {FRAMEWORK_OPTIONS.map(f => (
              <button
                key={f}
                onClick={() => setFramework(f === framework ? '' : f)}
                className={`flex-shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-semibold ${framework === f ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500'}`}
              >
                {f}
              </button>
            ))}
            <button
              onClick={() => setScopeChapter(!scopeChapter)}
              className={`flex-shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-semibold ml-auto ${scopeChapter ? 'bg-secondary text-white' : 'bg-gray-100 text-gray-500'}`}
            >
              僅本章節
            </button>
          </div>
        </div>

        <div className="overflow-y-auto scrollbar-hide px-4 py-3 space-y-2.5" style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 12rem)' }}>
          {loading && <p className="text-center text-xs text-gray-400 py-6">載入中…</p>}
          {!loading && filtered.length === 0 && (
            <div className="text-center py-8">
              <Tag size={28} className="text-gray-200 mx-auto mb-2" />
              <p className="text-xs text-gray-400">尚無已標記的段落</p>
              <p className="text-[10px] text-gray-300 mt-1">AI 生成或撰寫內容後，會自動存入內容庫供日後重複使用</p>
            </div>
          )}
          {filtered.map(s => {
            const SrcIcon = SOURCE_ICON[s.dataSource] || Sparkles;
            return (
              <div key={s.id} className="bg-gray-50 rounded-2xl p-3 border border-gray-100">
                <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                  <span className="badge text-[9px] font-bold bg-primary/10 text-primary">{s.framework}</span>
                  <span className="badge text-[9px] font-medium bg-white text-gray-400 flex items-center gap-1">
                    <SrcIcon size={9} /> {SOURCE_LABEL[s.dataSource] || 'AI生成'}
                  </span>
                  <span className="text-[9px] text-gray-400 truncate">{s.chapterTitle} · {s.sectionTitle}</span>
                </div>
                <p className="text-xs text-gray-700 leading-relaxed line-clamp-3">{s.content}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-[9px] text-gray-300">{s.charCount} 字</span>
                  <button
                    onClick={() => {
                      onInsert(s.content);
                      setInsertedId(s.id);
                      setTimeout(() => setInsertedId(null), 1200);
                    }}
                    className="flex items-center gap-1 text-[10px] font-bold text-white bg-primary px-2.5 py-1 rounded-lg active:scale-95"
                  >
                    {insertedId === s.id ? <Check size={11} /> : <Zap size={11} />}
                    {insertedId === s.id ? '已插入' : '套用（零算力）'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
