import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../backend/index.js';
import {
  Wand2, ChevronDown, ChevronRight, CheckCircle2, Circle,
  FileText, BookOpen, AlertTriangle, Lightbulb, ArrowLeft,
  ClipboardList, Building2, Users, TreePine, Shield,
  Download, RefreshCw, Star, Loader2, Info, ShieldCheck, LayoutTemplate, Zap
} from 'lucide-react';
import { createTrustRecord, insertTrustRecord, unlockTrustRecord, listTrustRecords, attachEvidence } from '../trustLib';
import TrustBadge from '../components/TrustBadge';
import { storage } from '../backend/index.js';
import { ai } from '../backend/index.js';
import { tagAndStoreSnippet, listSnippets } from '../contentLibrary';
import { ESG_GUIDE, createReportFromTemplate, TEMPLATE_STATS } from '../reportTemplate';
import { Camera } from 'lucide-react';

const CHECKLIST_DB_KEY = 'wizard-checklist-v1';

export default function DataWizardPage() {
  const navigate = useNavigate();
  const [checkedDocs, setCheckedDocs] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [expandedSections, setExpandedSections] = useState({});
  const [activeSubTab, setActiveSubTab] = useState({});
  const [trustByDocKey, setTrustByDocKey] = useState({});
  const [ocrLoadingKey, setOcrLoadingKey] = useState(null);
  const [ocrError, setOcrError] = useState(null);
  const [applyingTemplate, setApplyingTemplate] = useState(false);
  const pendingOcrRef = React.useRef(null);
  const fileInputRef = React.useRef(null);

  useEffect(() => {
    loadChecklist();
    loadTrust();
  }, []);

  const loadChecklist = async () => {
    try {
      const data = await db.get('wizard_data', CHECKLIST_DB_KEY);
      if (data?.checkedDocs) setCheckedDocs(data.checkedDocs);
    } catch (e) { /* ignore */ }
    setLoading(false);
  };

  const loadTrust = async () => {
    const records = await listTrustRecords();
    const map = {};
    records.forEach(r => { if (r.docKey) map[r.docKey] = r; });
    setTrustByDocKey(map);
  };

  const saveChecklist = useCallback(async (updated) => {
    setSaving(true);
    try {
      await db.upsert('wizard_data', { checkedDocs: updated }, CHECKLIST_DB_KEY);
    } catch (e) { /* ignore */ }
    setSaving(false);
  }, []);

  const toggleDoc = async (docKey, doc, chapter) => {
    const willCheck = !checkedDocs[docKey];
    const updated = { ...checkedDocs, [docKey]: willCheck };
    setCheckedDocs(updated);
    saveChecklist(updated);

    // 5T 信任封印：勾選收集完成即封裝一則不可竄改的信任紀錄
    if (willCheck && doc && !trustByDocKey[docKey]) {
      const record = createTrustRecord({
        category: chapter?.chapterTitle || '',
        label: doc.name,
        sourceOrigin: doc.source,
        formula: '單據收集確認（人工勾選 + 時間戳封印）',
        impactMetric: doc.name,
        docKey,
      });
      try {
        const inserted = await insertTrustRecord(record);
        setTrustByDocKey(prev => ({ ...prev, [docKey]: inserted }));
      } catch (e) { /* ignore trust ledger failure, checklist state already saved */ }
    } else if (!willCheck && trustByDocKey[docKey]?.id) {
      try {
        const rec = await unlockTrustRecord(trustByDocKey[docKey].id, '取消勾選');
        setTrustByDocKey(prev => ({ ...prev, [docKey]: rec }));
      } catch (e) { /* ignore */ }
    }
  };

  const triggerOcrUpload = (docKey, doc, chapter, section) => {
    pendingOcrRef.current = { docKey, doc, chapter, section };
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const handleOcrFileChange = async (e) => {
    const file = e.target.files?.[0];
    const pending = pendingOcrRef.current;
    e.target.value = '';
    if (!file || !pending) return;
    const { docKey, doc, chapter, section } = pending;
    setOcrError(null);
    setOcrLoadingKey(docKey);
    try {
      const { url } = await storage.upload(file, file.name || 'document.jpg');
      const { json, text } = await ai.run(
        `這是一份企業永續報告用單據／文件的照片，用途為「${doc.name}」（來源部門：${doc.source}）。請用繁體中文條列出其中可辨識的關鍵數據（如日期、金額、數量、單位、對象名稱），若模糊或無法辨識請說明「無法辨識」。輸出簡短摘要（100字內）。`,
        { images: [url], json: true }
      );
      const summary = (json && (json.summary || json.text)) || text || '已辨識，但未取得摘要文字';
      // 存入內容庫（萬能基地），標記為 OCR 來源
      tagAndStoreSnippet({
        content: `【${doc.name} OCR辨識摘要】${summary}`,
        chapterTitle: chapter?.chapterTitle,
        sectionTitle: section?.sectionTitle,
        dataSource: 'ocr',
      });
      // 建立或補強信任紀錄，附加拍照佐證
      let rec = trustByDocKey[docKey];
      if (!rec) {
        const record = createTrustRecord({
          category: chapter?.chapterTitle || '',
          label: doc.name,
          sourceOrigin: doc.source,
          formula: '單據收集確認（拍照上傳 + AI OCR 辨識 + 時間戳封印）',
          impactMetric: doc.name,
          docKey,
        });
        rec = await insertTrustRecord(record);
      }
      const updated = await attachEvidence(rec.id, { photoUrl: url, ocrSummary: summary });
      setTrustByDocKey(prev => ({ ...prev, [docKey]: { ...rec, ...updated } }));
      // 自動勾選該項單據
      if (!checkedDocs[docKey]) {
        const updatedChecked = { ...checkedDocs, [docKey]: true };
        setCheckedDocs(updatedChecked);
        saveChecklist(updatedChecked);
      }
    } catch (err) {
      console.error('OCR upload failed', err);
      setOcrError(docKey);
      setTimeout(() => setOcrError(null), 3000);
    }
    setOcrLoadingKey(null);
  };

  // 一鍵套用：依 GRI+SASB+TCFD+SDGs 完整範本建立報告，並零算力套用已收集的內容庫資料（OCR摘要／AI已生成段落）
  const applyTemplateOneClick = async () => {
    setApplyingTemplate(true);
    try {
      const templateReport = createReportFromTemplate({ title: '新永續報告（GRI完整框架）' });
      const librarySnippets = await listSnippets({});
      let reusedCount = 0;
      templateReport.chapters.forEach(ch => {
        const matches = librarySnippets.filter(s => s.chapterTitle === ch.title);
        if (matches.length === 0) return;
        ch.sections.forEach(sec => {
          if (sec.content) return;
          const hit = matches.find(m => m.sectionTitle === sec.title) || matches[0];
          if (hit) {
            sec.content = `【已收集資料零算力套用】${hit.content}`;
            reusedCount++;
          }
        });
      });
      const inserted = await db.insert('reports', templateReport);
      const record = createTrustRecord({
        category: '範本套用',
        label: '一鍵套用 GRI 完整框架範本',
        sourceOrigin: '資料收集精靈',
        formula: `套用 ${TEMPLATE_STATS.chapters} 章 / ${TEMPLATE_STATS.sections} 段落骨架，${reusedCount} 段落零算力重用既有內容庫資料`,
        impactMetric: inserted.title,
        docKey: `template_apply_${inserted.id}`,
      });
      try { await insertTrustRecord(record); } catch (e) { /* ignore */ }
      navigate(`/report/${inserted.id}`);
    } catch (e) {
      console.error('applyTemplateOneClick failed', e);
    }
    setApplyingTemplate(false);
  };

  const toggleSection = (sid) => {
    setExpandedSections(prev => ({ ...prev, [sid]: !prev[sid] }));
  };

  const setSubTab = (sid, tab) => {
    setActiveSubTab(prev => ({ ...prev, [sid]: tab }));
  };

  // ── Stats ────────────────────────────────────────────────────────────────
  const totalDocs = ESG_GUIDE.flatMap(ch => ch.sections.flatMap(s => s.documents)).length;
  const checkedCount = Object.values(checkedDocs).filter(Boolean).length;
  const overallPct = totalDocs > 0 ? Math.round((checkedCount / totalDocs) * 100) : 0;

  const chapterStats = ESG_GUIDE.map(ch => {
    const docs = ch.sections.flatMap(s => s.documents);
    const done = docs.filter(d => checkedDocs[`${ch.chapterId}_${d.name}`]).length;
    return { total: docs.length, done, pct: docs.length > 0 ? Math.round((done / docs.length) * 100) : 0 };
  });

  const activeChapter = ESG_GUIDE[activeChapterIdx];
  const activeStat = chapterStats[activeChapterIdx];

  const priorityLabel = { high: '必要', medium: '建議', low: '選填' };
  const priorityColor = {
    high: 'bg-red-50 text-red-600',
    medium: 'bg-amber-50 text-amber-600',
    low: 'bg-gray-50 text-gray-400',
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-[rgb(var(--rgb-bg))]">
        <Loader2 size={28} className="text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-[rgb(var(--rgb-bg))]">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleOcrFileChange}
      />
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="pt-[env(safe-area-inset-top)] bg-gradient-to-br from-[#1a3a2e] via-primary to-secondary relative overflow-hidden flex-shrink-0">
        <div className="absolute inset-0 opacity-[0.07]">
          <svg width="100%" height="100%" viewBox="0 0 400 200">
            <circle cx="350" cy="20" r="60" fill="white" />
            <circle cx="30" cy="30" r="35" fill="white" />
          </svg>
        </div>
        <div className="relative px-5 md:px-8 pt-4 pb-5">
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={() => navigate(-1)}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white/15 active:bg-white/25"
            >
              <ArrowLeft size={20} className="text-white" />
            </button>
            <div className="flex items-center gap-2 flex-1">
              <Wand2 size={20} className="text-emerald-200" />
              <div>
                <h1 className="text-white font-display font-bold text-lg leading-none">資料收集精靈</h1>
                <p className="text-emerald-200/70 text-[10px] mt-0.5">逐步引導填寫所有數據來源</p>
              </div>
            </div>
            {saving && <Loader2 size={16} className="text-white/60 animate-spin" />}
            <button
              onClick={() => navigate('/trust')}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white/15 active:bg-white/25 flex-shrink-0"
              title="信任與隱私中心"
            >
              <ShieldCheck size={16} className="text-emerald-200" />
            </button>
          </div>

          {/* Overall progress */}
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-white/90 text-xs font-semibold">整體收集進度</span>
              <span className="text-emerald-200 text-xs font-bold">{checkedCount} / {totalDocs} 份</span>
            </div>
            <div className="h-2 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-300 to-green-400 rounded-full transition-all duration-500"
                style={{ width: `${overallPct}%` }}
              />
            </div>
            <div className="flex justify-between mt-1.5">
              <span className="text-emerald-200/60 text-[10px]">0%</span>
              <span className="text-emerald-200 text-[10px] font-bold">{overallPct}% 完成</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Chapter Selector ─────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100 shadow-sm flex-shrink-0">
        <div className="flex overflow-x-auto scrollbar-hide px-3 py-2 gap-2">
          {ESG_GUIDE.map((ch, idx) => {
            const stat = chapterStats[idx];
            const isActive = idx === activeChapterIdx;
            return (
              <button
                key={ch.chapterId}
                onClick={() => setActiveChapterIdx(idx)}
                className={`flex-shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r ' + ch.colorClass + ' text-white shadow-md'
                    : 'bg-gray-50 text-gray-500'
                }`}
              >
                <span>{ch.emoji}</span>
                <span className="whitespace-nowrap">
                  {ch.chapterTitle.split('：')[1] || ch.chapterTitle}
                </span>
                <span className={`badge text-[10px] font-bold ${
                  isActive ? 'bg-white/25 text-white' : 'bg-white text-gray-500'
                }`}>
                  {stat.done}/{stat.total}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Chapter Progress Bar ─────────────────────────────────────────── */}
      <div className="bg-white px-5 md:px-8 pt-2.5 pb-3 border-b border-gray-50 flex-shrink-0">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-bold text-gray-700">{activeChapter.chapterTitle}</span>
          <span className={`text-xs font-bold ${activeChapter.textColor}`}>{activeStat.pct}%</span>
        </div>
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full bg-gradient-to-r ${activeChapter.colorClass} rounded-full transition-all duration-500`}
            style={{ width: `${activeStat.pct}%` }}
          />
        </div>
        <p className="text-[10px] text-gray-400 mt-1">{activeChapter.sections.length} 個段落 · 共 {activeChapter.sections.flatMap(s => s.documents).length} 份單據</p>
      </div>

      {/* ── Section List ─────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto scrollbar-hide px-5 md:px-8 pt-3 pb-[calc(4rem+env(safe-area-inset-bottom,0px))]">
        <div className="space-y-3">
          {activeChapter.sections.map((section, sIdx) => {
            const sectionDocs = section.documents;
            const doneCount = sectionDocs.filter(d => checkedDocs[`${activeChapter.chapterId}_${d.name}`]).length;
            const sectionPct = sectionDocs.length > 0 ? Math.round((doneCount / sectionDocs.length) * 100) : 0;
            const isExpanded = expandedSections[section.id];
            const subTab = activeSubTab[section.id] || 'checklist';
            const isComplete = doneCount === sectionDocs.length;

            return (
              <div
                key={section.id}
                className="card overflow-hidden animate-fade-in-up"
                style={{ animationDelay: `${sIdx * 60}ms` }}
              >
                {/* Section Header */}
                <button
                  onClick={() => toggleSection(section.id)}
                  className="w-full p-4 flex items-start gap-3 text-left active:bg-gray-50"
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                    isComplete ? 'bg-green-500' : activeChapter.bgLight
                  }`}>
                    {isComplete
                      ? <CheckCircle2 size={16} className="text-white" />
                      : <FileText size={16} className={activeChapter.textColor} />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-gray-800 text-sm leading-snug">{section.sectionTitle}</h3>
                      <ChevronDown
                        size={16}
                        className={`text-gray-300 flex-shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                      />
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      {section.griRef && (
                        <span className={`badge text-[9px] font-semibold flex-shrink-0 ${activeChapter.bgLight} ${activeChapter.textColor}`}>
                          {section.griRef}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      {/* mini progress */}
                      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full bg-gradient-to-r ${activeChapter.colorClass} rounded-full transition-all`}
                          style={{ width: `${sectionPct}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-gray-400 font-medium flex-shrink-0">
                        {doneCount}/{sectionDocs.length} 份
                      </span>
                    </div>
                  </div>
                </button>

                {/* Expanded Content */}
                {isExpanded && (
                  <div className="border-t border-gray-50 animate-fade-in">
                    {/* Sub-tabs */}
                    <div className="flex border-b border-gray-50 bg-gray-50/50">
                      {[
                        { key: 'checklist', label: '📁 單據清單' },
                        { key: 'submit', label: '📋 應繳交內容' },
                        { key: 'tips', label: '💡 收集提示' },
                      ].map(t => (
                        <button
                          key={t.key}
                          onClick={() => setSubTab(section.id, t.key)}
                          className={`flex-1 py-2 text-[11px] font-semibold transition-colors ${
                            subTab === t.key
                              ? activeChapter.textColor + ' bg-white'
                              : 'text-gray-400'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    {/* Checklist Tab */}
                    {subTab === 'checklist' && (
                      <div className="p-4 space-y-2.5">
                        {sectionDocs.map((doc, dIdx) => {
                          const docKey = `${activeChapter.chapterId}_${doc.name}`;
                          const isChecked = !!checkedDocs[docKey];
                          return (
                            <div
                              key={dIdx}
                              className={`rounded-xl border transition-all ${
                                isChecked
                                  ? 'bg-green-50 border-green-100'
                                  : `bg-white ${activeChapter.borderColor} border`
                              }`}
                            >
              <div className="p-3 flex items-start gap-2.5">
                                <button
                                  onClick={() => toggleDoc(docKey, doc, activeChapter)}
                                  className={`w-5 h-5 rounded-full border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-all ${
                                    isChecked
                                      ? 'bg-green-500 border-green-500'
                                      : 'border-gray-300 bg-white'
                                  }`}
                                >
                                  {isChecked && <CheckCircle2 size={12} className="text-white" />}
                                </button>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-start justify-between gap-2">
                                    <p className={`text-xs font-semibold leading-snug ${
                                      isChecked ? 'text-green-700 line-through' : 'text-gray-800'
                                    }`}>
                                      {doc.name}
                                    </p>
                                    <span className={`badge flex-shrink-0 text-[10px] font-semibold ${priorityColor[doc.priority]}`}>
                                      {priorityLabel[doc.priority]}
                                    </span>
                                  </div>
                                  <div className="mt-1.5 bg-gray-50 rounded-lg px-2.5 py-1.5">
                                    <p className="text-[10px] text-gray-400 font-medium mb-0.5">📂 來源：{doc.source}</p>
                                    <p className="text-[10px] text-gray-600 leading-snug">🔧 {doc.method}</p>
                                  </div>
                                  <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                                    {isChecked && trustByDocKey[docKey] && (
                                      <TrustBadge record={trustByDocKey[docKey]} />
                                    )}
                                    <button
                                      onClick={() => triggerOcrUpload(docKey, doc, activeChapter, section)}
                                      disabled={ocrLoadingKey === docKey}
                                      className={`flex items-center gap-1 text-[9px] font-semibold px-2 py-1 rounded-full ${
                                        trustByDocKey[docKey]?.evidence?.photoUrl
                                          ? 'bg-blue-50 text-blue-500'
                                          : 'bg-gray-100 text-gray-500'
                                      } active:opacity-70 disabled:opacity-50`}
                                    >
                                      {ocrLoadingKey === docKey
                                        ? <Loader2 size={10} className="animate-spin" />
                                        : <Camera size={10} />}
                                      {ocrLoadingKey === docKey
                                        ? 'AI辨識中…'
                                        : trustByDocKey[docKey]?.evidence?.photoUrl ? '重新拍照' : '拍照辨識單據'}
                                    </button>
                                    {ocrError === docKey && (
                                      <span className="text-[9px] text-red-400">辨識失敗，請重試</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] text-gray-400">
                            <span className="text-red-400">●</span> 必要 &nbsp;
                            <span className="text-amber-500">●</span> 建議 &nbsp;
                            <span className="text-gray-300">●</span> 選填
                          </span>
                          {doneCount < sectionDocs.length && (
                            <button
                              onClick={() => {
                                const updates = {};
                                sectionDocs.filter(d => d.priority === 'high').forEach(d => {
                                  updates[`${activeChapter.chapterId}_${d.name}`] = true;
                                });
                                const newChecked = { ...checkedDocs, ...updates };
                                setCheckedDocs(newChecked);
                                saveChecklist(newChecked);
                              }}
                              className={`text-[10px] ${activeChapter.textColor} font-semibold active:opacity-70`}
                            >
                              全選必要項
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Submit Content Tab */}
                    {subTab === 'submit' && (
                      <div className="p-4">
                        <div className={`rounded-2xl ${activeChapter.bgLight} border ${activeChapter.borderColor} p-4`}>
                          <div className="flex items-center gap-2 mb-2.5">
                            <ClipboardList size={16} className={activeChapter.textColor} />
                            <span className={`text-xs font-bold ${activeChapter.textColor}`}>此段落應揭露的完整內容</span>
                            {section.griRef && (
                              <span className="badge ml-auto text-[9px] bg-white/70 text-gray-500 font-medium flex-shrink-0">
                                {section.griRef}
                              </span>
                            )}
                          </div>
                          {section.submitContent.split('\n').map((line, li) => (
                            <div key={li} className="flex items-start gap-2 mb-2 last:mb-0">
                              <span className="text-gray-400 text-xs flex-shrink-0 mt-0.5">•</span>
                              <p className="text-xs text-gray-700 leading-relaxed">{line.replace(/^[①②③④⑤⑥⑦]/, '').trim()}</p>
                            </div>
                          ))}
                        </div>
                        <div className="mt-3 bg-amber-50 border border-amber-100 rounded-xl p-3 flex items-start gap-2">
                          <AlertTriangle size={14} className="text-amber-500 flex-shrink-0 mt-0.5" />
                          <p className="text-[11px] text-amber-700 leading-relaxed">
                            確保所有必要單據（紅色標記）已收集完成後，再開始撰寫此段落，可避免數據補填問題。
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Tips Tab */}
                    {subTab === 'tips' && (
                      <div className="p-4">
                        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4">
                          <div className="flex items-center gap-2 mb-2.5">
                            <Lightbulb size={16} className="text-emerald-600" />
                            <span className="text-xs font-bold text-emerald-700">資深顧問提示</span>
                          </div>
                          <p className="text-xs text-gray-700 leading-relaxed">{section.collectionTip}</p>
                        </div>

                        <div className="mt-3 bg-white border border-gray-100 rounded-xl p-3">
                          <p className="text-[11px] font-semibold text-gray-600 mb-2">📬 主要聯絡部門</p>
                          <div className="flex flex-wrap gap-1.5">
                            {[...new Set(section.documents.map(d => d.source.split('/')[0].trim()))].map((src, i) => (
                              <span key={i} className={`text-[10px] px-2 py-1 rounded-lg ${activeChapter.bgLight} ${activeChapter.textColor} font-medium`}>
                                {src}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── One-click Apply Banner ───────────────────────────────────────── */}
      <div className="px-4 pt-1 pb-2 bg-white border-t border-gray-50 flex-shrink-0">
        <button
          onClick={applyTemplateOneClick}
          disabled={applyingTemplate}
          className="w-full flex items-center gap-3 rounded-2xl p-3 bg-gradient-to-r from-primary/10 to-secondary/10 border border-primary/15 active:scale-[0.98] transition-transform disabled:opacity-60"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center flex-shrink-0">
            {applyingTemplate ? <Loader2 size={16} className="text-white animate-spin" /> : <LayoutTemplate size={16} className="text-white" />}
          </div>
          <div className="flex-1 text-left">
            <p className="text-xs font-bold text-gray-800">一鍵套用完整 GRI 框架範本</p>
            <p className="text-[10px] text-gray-400">{TEMPLATE_STATS.chapters} 章 · {TEMPLATE_STATS.sections} 段落 · 零算力套用已收集資料</p>
          </div>
          <Zap size={14} className="text-primary flex-shrink-0" />
        </button>
      </div>

      {/* ── Bottom Summary Bar ───────────────────────────────────────────── */}
      <div className="bg-white border-t border-gray-100 px-4 py-3 pb-[calc(4.25rem+env(safe-area-inset-bottom,0px))] lg:pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] flex items-center gap-3 flex-shrink-0">
        <div className="flex-1">
          <p className="text-xs font-bold text-gray-700">
            {overallPct === 100 ? '🎉 所有單據已完成收集！' : `已收集 ${checkedCount}/${totalDocs} 份單據`}
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">進度已自動儲存</p>
        </div>
        <button
          onClick={() => navigate('/reports')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r ${activeChapter.colorClass} active:scale-95 transition-transform shadow-sm`}
        >
          <BookOpen size={14} />
          前往撰寫
        </button>
      </div>
    </div>
  );
}
