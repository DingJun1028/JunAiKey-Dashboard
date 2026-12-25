import React, { useState } from 'react';
import { download } from '../backend/index.js';
import { exportReport } from '../reportExport';
import useModalDismiss from '../hooks/useModalDismiss';
import { X, FileText, FileDown, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function ExportModal({ visible, onClose, report, globalCtx }) {
  const [busy, setBusy] = useState(null); // 'pdf' | 'docx' | null
  const [result, setResult] = useState(null); // { ok: boolean }

  const requestClose = () => { if (!busy) onClose(); };
  useModalDismiss(visible, requestClose);

  const doExport = async (kind) => {
    if (!report || busy) return;
    setBusy(kind);
    setResult(null);
    try {
      const { file, filename } = await exportReport(report, globalCtx, kind);
      await download.saveFile(file, filename);
      setResult({ ok: true });
      setTimeout(() => { setResult(null); onClose(); }, 1400);
    } catch (e) {
      console.error('export failed', e);
      setResult({ ok: false, error: e?.message || '請確認已登入且 docs-render 已部署。' });
    }
    setBusy(null);
  };

  if (!visible) return null;

  const totalChars = (report?.chapters || []).reduce(
    (a, ch) => a + (ch.sections || []).reduce((b, s) => b + (s.content?.length || 0), 0),
    0
  );
  const chartCount = (report?.chapters || []).reduce(
    (a, ch) => a + (ch.sections || []).reduce((b, s) => b + (s.charts?.length || 0), 0),
    0
  );

  return (
    <div
      className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={requestClose}
      role="dialog"
      aria-modal="true"
      aria-label="匯出報告"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md mx-3 bg-[rgb(var(--rgb-bg))] rounded-3xl animate-scale-in overflow-hidden"
      >
        {/* Handle */}
        <div className="pt-2.5 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-gray-300" />
        </div>

        <div className="px-5 pt-3 pb-6">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-display font-bold text-gray-800 text-lg">匯出報告</h3>
            <button
              onClick={() => { if (!busy) onClose(); }}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 active:bg-gray-200"
            >
              <X size={16} className="text-gray-500" />
            </button>
          </div>
          <p className="text-xs text-gray-400 mb-4">
            將「{report?.title || '永續報告'}」導出為正式文件
          </p>

          {/* Summary */}
          <div className="card flex items-center gap-3 p-3.5 mb-4">
            <div className="flex-1">
              <p className="text-[11px] text-gray-400">報告規模</p>
              <p className="text-sm font-bold text-gray-800">{totalChars.toLocaleString()} 字</p>
            </div>
            <div className="w-px h-8 bg-gray-100" />
            <div className="flex-1">
              <p className="text-[11px] text-gray-400">章節</p>
              <p className="text-sm font-bold text-gray-800">{report?.chapters?.length || 0} 章</p>
            </div>
            <div className="w-px h-8 bg-gray-100" />
            <div className="flex-1">
              <p className="text-[11px] text-gray-400">圖表</p>
              <p className="text-sm font-bold text-gray-800">{chartCount} 張</p>
            </div>
          </div>

          {/* Options */}
          <div className="space-y-2.5">
            <button
              onClick={() => doExport('pdf')}
              disabled={!!busy}
              className="card w-full flex items-center gap-3.5 p-4 active:scale-[0.98] transition-transform disabled:opacity-60"
            >
              <div className="w-11 h-11 rounded-xl bg-red-50 flex items-center justify-center flex-shrink-0">
                {busy === 'pdf' ? <Loader2 size={20} className="text-red-500 animate-spin" /> : <FileText size={20} className="text-red-500" />}
              </div>
              <div className="flex-1 text-left">
                <p className="font-bold text-gray-800 text-sm">PDF 文件</p>
                <p className="text-[11px] text-gray-400">含封面、目錄、章節與向量圖表，適合正式呈交</p>
              </div>
              {result?.ok && busy === null ? null : <FileDown size={16} className="text-gray-300" />}
            </button>

            <button
              onClick={() => doExport('docx')}
              disabled={!!busy}
              className="card w-full flex items-center gap-3.5 p-4 active:scale-[0.98] transition-transform disabled:opacity-60"
            >
              <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
                {busy === 'docx' ? <Loader2 size={20} className="text-blue-500 animate-spin" /> : <FileText size={20} className="text-blue-500" />}
              </div>
              <div className="flex-1 text-left">
                <p className="font-bold text-gray-800 text-sm">Word 文件</p>
                <p className="text-[11px] text-gray-400">可編輯格式，圖表轉為資料表，方便後續編修</p>
              </div>
              <FileDown size={16} className="text-gray-300" />
            </button>
          </div>

          {/* Result feedback */}
          {result && (
            <div
              className={`mt-4 rounded-xl px-4 py-3 flex items-center gap-2 animate-fade-in ${
                result.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
              }`}
            >
              {result.ok ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
              <p className="text-xs font-medium">
                {result.ok ? '文件已產生並開始下載' : (result.error || '匯出失敗，請稍後重試')}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
