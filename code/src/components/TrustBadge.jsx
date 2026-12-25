import React, { useState } from 'react';
import { ShieldCheck, ShieldOff, X, Fingerprint, Clock, Hash, GitCommitVertical, ScanLine } from 'lucide-react';
import { FIVE_T } from '../trustLib';
import useModalDismiss from '../hooks/useModalDismiss';

function fmtTime(ts) {
  if (!ts) return '—';
  try {
    return new Date(ts).toLocaleString('zh-TW', { hour12: false });
  } catch {
    return '—';
  }
}

// 顯示一筆「萬能元件心核」信任紀錄的小徽章，點擊展開完整溯源明細
export default function TrustBadge({ record, size = 'sm' }) {
  const [open, setOpen] = useState(false);
  useModalDismiss(open, () => setOpen(false));
  if (!record) return null;
  const locked = record.locked !== false;

  return (
    <>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen(true); }}
        className={`inline-flex items-center gap-1 rounded-full font-semibold transition-colors ${
          locked ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-400'
        } ${size === 'sm' ? 'px-1.5 py-0.5 text-[9px]' : 'px-2.5 py-1 text-[11px]'}`}
      >
        {locked ? <ShieldCheck size={size === 'sm' ? 9 : 12} /> : <ShieldOff size={size === 'sm' ? 9 : 12} />}
        {locked ? '已封存' : '已解鎖'}
      </button>

      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center"
          style={{ height: 'var(--visual-height, 100dvh)' }}
          onClick={(e) => { e.stopPropagation(); setOpen(false); }}
          role="dialog"
          aria-modal="true"
          aria-label="信任紀錄溯源"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md mx-3 bg-white rounded-3xl p-5 animate-scale-in overflow-y-auto"
            style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 3rem)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${locked ? 'bg-emerald-500' : 'bg-gray-300'}`}>
                  {locked ? <ShieldCheck size={16} className="text-white" /> : <ShieldOff size={16} className="text-white" />}
                </div>
                <div>
                  <p className="font-bold text-gray-800 text-sm">信任紀錄溯源</p>
                  <p className="text-[10px] text-gray-400">萬能元件心核 · 5T 協議封印</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100">
                <X size={16} className="text-gray-500" />
              </button>
            </div>

            <div className="bg-gray-50 rounded-2xl p-3.5 mb-3">
              <p className="text-xs font-bold text-gray-700 mb-1">{record.label || '未命名項目'}</p>
              <p className="text-[10px] text-gray-400">{record.category} · 來源：{record.sourceOrigin || '—'}</p>
            </div>

            <div className="space-y-2 mb-4">
              <div className="flex items-start gap-2">
                <Fingerprint size={13} className="text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] text-gray-400">唯一識別碼（可溯源 Traceable）</p>
                  <p className="text-[11px] font-mono text-gray-700 break-all">{record.uuid}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Hash size={13} className="text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] text-gray-400">雜湊指紋（不可篡改 Trustworthy）</p>
                  <p className="text-[11px] font-mono text-gray-700 break-all">{record.hash}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock size={13} className="text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] text-gray-400">封印時間戳（可追蹤 Trackable）</p>
                  <p className="text-[11px] text-gray-700">{fmtTime(record.timestamp)}</p>
                </div>
              </div>
            </div>

            {record.evidence && (record.evidence.photoUrl || record.evidence.ocrSummary) && (
              <div className="mb-4">
                <p className="text-[10px] font-bold text-gray-500 mb-1.5 flex items-center gap-1">
                  <ScanLine size={11} /> OCR 佐證單據
                </p>
                <div className="bg-gray-50 rounded-xl p-2.5 flex gap-2.5">
                  {record.evidence.photoUrl && (
                    <img src={record.evidence.photoUrl} alt="佐證單據" className="w-14 h-14 rounded-lg object-cover flex-shrink-0 border border-gray-100" />
                  )}
                  <p className="text-[10px] text-gray-600 leading-relaxed flex-1">{record.evidence.ocrSummary || '（無摘要）'}</p>
                </div>
              </div>
            )}

            {record.history?.length > 0 && (
              <div className="mb-2">
                <p className="text-[10px] font-bold text-gray-500 mb-1.5 flex items-center gap-1">
                  <GitCommitVertical size={11} /> 生命週期紀錄
                </p>
                <div className="space-y-1.5">
                  {record.history.map((h, i) => (
                    <div key={i} className="flex items-center gap-2 text-[10px] text-gray-500 bg-gray-50 rounded-lg px-2.5 py-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                        h.action === 'created' ? 'bg-emerald-400' : h.action === 'unlocked' ? 'bg-amber-400' : h.action === 'evidence_attached' ? 'bg-blue-400' : 'bg-gray-400'
                      }`} />
                      <span className="font-medium">
                        {h.action === 'created' ? '建立並封印' : h.action === 'unlocked' ? '解鎖（例外變更）' : h.action === 'evidence_attached' ? '附加 OCR 佐證單據' : '重新封印'}
                      </span>
                      <span className="ml-auto text-gray-400">{fmtTime(h.at)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="text-[9px] text-gray-300 leading-relaxed mt-3">
              此為應用內部資料治理與溯源機制（雜湊指紋 + 時間戳），用於強化紀錄可信度，非官方第三方認證。
            </p>
          </div>
        </div>
      )}
    </>
  );
}
