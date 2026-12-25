import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../backend/index.js';
import { extractPlaceholders } from '../context';
import ProgressRing from '../components/ProgressRing';
import { createReportFromTemplate } from '../reportTemplate';
import useModalDismiss from '../hooks/useModalDismiss';
import { Plus, FileText, Search, Trash2, AlertTriangle, X } from 'lucide-react';

export default function ReportsPage() {
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useModalDismiss(!!deleteConfirm, () => setDeleteConfirm(null));

  useEffect(() => { loadReports(); }, []);

  const loadReports = async () => {
    try {
      const data = await db.select('reports', {}, { order: '-updatedAt' });
      setReports(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const createReport = async () => {
    // 一鍵套用：GRI + SASB + TCFD + SDGs 完整框架章節骨架（單一事實來源見 reportTemplate.js）
    const report = await db.insert('reports', createReportFromTemplate());
    navigate(`/report/${report.id}`);
  };

  const deleteReport = async (id) => {
    await db.delete('reports', id);
    setReports(prev => prev.filter(r => r.id !== id));
    setDeleteConfirm(null);
  };

  const filtered = reports.filter(r => {
    if (filter === 'draft' && r.status !== 'draft') return false;
    if (filter === 'completed' && r.status !== 'completed') return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const text = [
        r.title,
        ...(r.chapters || []).flatMap(ch => [ch.title, ...(ch.sections || []).flatMap(s => [s.title, s.content])]),
      ].filter(Boolean).join(' ').toLowerCase();
      if (!text.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="h-full overflow-y-auto scrollbar-hide pb-[calc(3.5rem+env(safe-area-inset-bottom,0px)+1rem)]">
      <div className="pt-[env(safe-area-inset-top)] bg-white border-b border-gray-100">
        <div className="px-5 md:px-8 pt-4 pb-3">
          <h1 className="font-display text-xl md:text-2xl font-bold text-gray-800">我的報告</h1>
          <p className="text-xs text-gray-400 mt-0.5">{reports.length} 份報告</p>
        </div>

        <div className="px-5 md:px-8 pb-3">
          <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2.5">
            <Search size={16} className="text-gray-400" />
            <input
              type="text"
              placeholder="搜尋報告..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent text-sm outline-none placeholder-gray-400 min-h-[44px]"
              aria-label="搜尋報告"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="min-h-[44px] min-w-[44px] flex items-center justify-center" aria-label="清除搜尋">
                <X size={14} className="text-gray-400" />
              </button>
            )}
          </div>
        </div>

        <div className="px-5 md:px-8 pb-3 flex gap-2">
          {[
            { key: 'all', label: '全部' },
            { key: 'draft', label: '草稿' },
            { key: 'completed', label: '已完成' },
          ].map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-all duration-200 min-h-[36px] ${
                filter === f.key
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-gray-100 text-gray-500'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 md:px-8 pt-4 space-y-3">
        {loading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => <div key={i} className="skeleton h-20 w-full" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 animate-fade-in">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
              <FileText className="text-primary" size={28} />
            </div>
            <p className="text-gray-500 font-medium">沒有找到報告</p>
            <p className="text-gray-400 text-xs mt-1">
              {searchQuery ? '嘗試其他搜尋關鍵字' : '點擊右下角建立新報告'}
            </p>
          </div>
        ) : (
          filtered.map((report, i) => {
            const secCount = (report.chapters || []).reduce((a, ch) => a + (ch.sections?.length || 0), 0);
            const filledCount = (report.chapters || []).reduce((a, ch) => a + (ch.sections || []).filter(s => s.content?.trim().length > 20).length, 0);
            const pct = secCount > 0 ? Math.round((filledCount / secCount) * 100) : 0;
            const todos = extractPlaceholders(report.chapters || []).length;

            return (
              <div
                key={report.id}
                className="card overflow-hidden animate-fade-in-up"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <button
                  onClick={() => navigate(`/report/${report.id}`)}
                  className="w-full p-4 text-left active:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <ProgressRing percent={pct} size={44} stroke={3.5} color="rgb(var(--rgb-secondary))" bgColor="rgba(var(--rgb-secondary), 0.1)" />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-gray-800 text-sm truncate">{report.title}</h3>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-[10px] text-gray-400">{report.chapters?.length || 0} 章 · {secCount} 段</span>
                        {todos > 0 && (
                          <span className="badge text-[10px] bg-amber-50 text-amber-600 font-medium flex items-center gap-0.5">
                            <AlertTriangle size={8} /> {todos}
                          </span>
                        )}
                        <span className={`badge text-[10px] font-semibold ${
                          report.status === 'completed' ? 'bg-primary/10 text-primary' : 'bg-gray-100 text-gray-500'
                        }`}>
                          {report.status === 'completed' ? '已完成' : '草稿'}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
                <div className="border-t border-gray-50 px-4 py-2 flex items-center justify-between">
                  <span className="text-[10px] text-gray-300">
                    {report.updatedAt ? new Date(report.updatedAt).toLocaleDateString('zh-TW') : ''}
                  </span>
                  <button
                    onClick={(e) => { e.stopPropagation(); setDeleteConfirm(report.id); }}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-gray-300 active:text-red-400 active:bg-red-50 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* FAB */}
      <button
        onClick={createReport}
        className="fixed right-5 md:right-8 bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] w-14 h-14 bg-gradient-to-br from-primary to-secondary rounded-2xl shadow-lg shadow-primary/25 flex items-center justify-center active:scale-90 transition-transform z-20"
      >
        <Plus className="text-white" size={26} />
      </button>

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div
          className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center p-6"
          style={{ height: 'var(--visual-height, 100dvh)' }}
          onClick={() => setDeleteConfirm(null)}
          role="dialog"
          aria-modal="true"
          aria-label="確定刪除報告"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="card p-6 w-full max-w-xs shadow-2xl animate-scale-in"
          >
            <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-3">
              <Trash2 size={22} className="text-red-500" />
            </div>
            <h3 className="font-bold text-gray-800 text-center">確定刪除？</h3>
            <p className="text-xs text-gray-400 text-center mt-1">此操作無法復原</p>
            <div className="flex gap-2 mt-5">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 rounded-xl bg-gray-100 text-gray-600 text-sm font-semibold active:scale-95 transition-transform"
              >
                取消
              </button>
              <button
                onClick={() => deleteReport(deleteConfirm)}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-semibold active:scale-95 transition-transform"
              >
                刪除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
