import React, { useState } from 'react';
import { BookMarked, X, Download, Eye, Globe } from 'lucide-react';
import { MODEL_REPORTS } from '../modelReports';
import useModalDismiss from '../hooks/useModalDismiss';

const TABS = [
  { key: 'tw', label: '台灣 Top 楷模' },
  { key: 'us', label: '美國 Top 楷模' },
];

export default function ModelReportLibraryModal({ open, onClose }) {
  const [tab, setTab] = useState('tw');

  useModalDismiss(open, onClose);

  if (!open) return null;

  const items = MODEL_REPORTS[tab] || [];

  return (
    <div
      className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="楷模報告圖書館"
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl overflow-hidden animate-scale-in mx-3"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 pt-4 pb-3 border-b border-gray-100 flex items-center gap-2 bg-gradient-to-r from-primary/5 to-secondary/5">
          <BookMarked size={18} className="text-primary" />
          <div className="flex-1">
            <h3 className="font-bold text-gray-800 text-sm">楷模報告圖書館</h3>
            <p className="text-[10px] text-gray-400">台灣 3 年內前 10 名 + 美國前 5 名楷模企業永續報告書</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100">
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-gray-50 flex items-center gap-1.5">
          {TABS.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold ${tab === t.key ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500'}`}
            >
              {t.label}
            </button>
          ))}
          <span className="ml-auto text-[10px] text-gray-400 flex items-center gap-1">
            <Globe size={10} /> 官方 PDF
          </span>
        </div>

        <div className="overflow-y-auto scrollbar-hide px-4 py-3 space-y-3" style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 10rem)' }}>
          {items.map((item, idx) => (
            <div key={idx} className="bg-gray-50 rounded-2xl p-3 border border-gray-100">
              <p className="text-sm font-bold text-gray-800 mb-2">{item.company}</p>
              <div className="flex flex-wrap gap-1.5">
                {item.reports.map((r, i) => (
                  <div key={i} className="flex items-center gap-1">
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-[10px] font-semibold text-white bg-primary px-2.5 py-1 rounded-lg active:scale-95"
                    >
                      <Eye size={10} /> {r.year} 閱讀
                    </a>
                    <a
                      href={r.url}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-[10px] font-semibold text-gray-600 bg-white border border-gray-200 px-2.5 py-1 rounded-lg active:scale-95"
                    >
                      <Download size={10} /> 下載
                    </a>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {items.length === 0 && (
            <p className="text-center text-xs text-gray-400 py-6">尚無資料</p>
          )}
        </div>
      </div>
    </div>
  );
}
