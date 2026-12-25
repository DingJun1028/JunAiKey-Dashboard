import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db, auth } from '../backend/index.js';
import { ai } from '../backend/index.js';
import { loadContext, buildContextPrompt, buildChapterSummary } from '../context';
import BenchmarkModal from '../components/BenchmarkModal';
import ContentLibraryModal from '../components/ContentLibraryModal';
import ModelReportLibraryModal from '../components/ModelReportLibraryModal';
import GlobalContextPanel from '../components/GlobalContextPanel';
import ChartModal from '../components/ChartModal';
import ChartRenderer from '../components/ChartRenderer';
import ExportModal from '../components/ExportModal';
import useModalDismiss from '../hooks/useModalDismiss';
import { tagAndStoreSnippet, listSnippets, snippetMatchesTarget, assembleZeroCompute } from '../contentLibrary';
import { useToast } from '../components/Toast';
import { saveReportVersion, listReportVersions, getReportVersion } from '../reportVersions';
import { listSectionComments, addSectionComment, deleteSectionComment } from '../sectionComments';
import { createTrustRecord, insertTrustRecord, simpleHash } from '../trustLib';
import { generateId } from '../reportTemplate';
import {
  ArrowLeft, Sparkles, Plus, Trash2, ChevronDown, ChevronRight,
  Wand2, BookOpen, X, Check, Loader2,
  TrendingUp, Globe2, BarChart3, Copy, CheckCircle2, ClipboardList, Info, FileSearch, Library, Rocket, Download, History, Tag, MoreVertical, MessageSquare, Paperclip, Fingerprint, ShieldCheck, BookMarked
} from 'lucide-react';

// 內容來源追溯（source provenance）—— 讓每個已填段落的內容都能回溯其來源
const SOURCE_META = {
  ai: { label: 'AI 生成', cls: 'bg-violet-50 text-violet-600' },
  library: { label: '零算力重用', cls: 'bg-emerald-50 text-emerald-600' },
  benchmark: { label: '標竿分析', cls: 'bg-amber-50 text-amber-600' },
  chart: { label: '圖表', cls: 'bg-blue-50 text-blue-600' },
};

// Chapter submit hints (keyed by chapter title keywords)
const CHAPTER_SUBMIT_HINTS = [
  {
    keywords: ['導論', '第一章'],
    color: 'bg-blue-50 border-blue-100',
    textColor: 'text-blue-700',
    iconColor: 'text-blue-500',
    requiredContent: [
      '報告涵蓋範疇與邊界（母公司/子公司）',
      '報告期間與適用框架（GRI/SASB/TCFD）',
      'CEO/董事長親簽聲明（含永續承諾）',
      '永續願景、核心目標及推動組織架構',
      '利害關係人鑑別方法與重大性議題矩陣',
    ],
    keyDocs: ['子公司清單', 'CEO聲明稿（親簽）', '利害關係人問卷結果', '重大性議題矩陣圖'],
  },
  {
    keywords: ['環境', '第二章'],
    color: 'bg-emerald-50 border-emerald-100',
    textColor: 'text-emerald-700',
    iconColor: 'text-emerald-500',
    requiredContent: [
      '溫室氣體排放量：範疇一、二（必要）、三（選填）',
      '能源消耗量及可再生能源比例',
      '取水量、廢水排放量（公噸）',
      '廢棄物總量及再利用/焚化/掩埋比例',
      '各項環境目標達成率與年度比較',
    ],
    keyDocs: ['台電電費帳單（全年）', 'GHG盤查報告', '第三方查驗聲明書', '廢棄物申報聯單', '台水帳單'],
  },
  {
    keywords: ['社會', '第三章'],
    color: 'bg-violet-50 border-violet-100',
    textColor: 'text-violet-700',
    iconColor: 'text-violet-500',
    requiredContent: [
      '員工人數（性別/雇用類型/地區別）',
      '新聘/離職人數及離職率',
      '年均教育訓練時數（性別別）',
      '女性主管比例及薪酬差距說明',
      '公益捐贈金額及員工志工時數',
    ],
    keyDocs: ['HR員工統計報表', '教育訓練時數統計', '薪酬統計報告', '志工時數記錄', '捐贈憑證'],
  },
  {
    keywords: ['治理', '第四章'],
    color: 'bg-amber-50 border-amber-100',
    textColor: 'text-amber-700',
    iconColor: 'text-amber-500',
    requiredContent: [
      '董事會組成（人數/性別/獨立董事比例）',
      '董事出席率及委員會設置說明',
      '企業風險管理架構與重大風險清單',
      '道德準則員工簽署率及違規案件統計',
      '供應商行為準則簽署率及稽核結果',
    ],
    keyDocs: ['董事名冊及出席記錄', '薪酬/審計委員會議事錄', 'ERM年度報告', '供應商評估問卷結果'],
  },
  {
    keywords: ['經濟', '第五章'],
    color: 'bg-sky-50 border-sky-100',
    textColor: 'text-sky-700',
    iconColor: 'text-sky-500',
    requiredContent: [
      '直接經濟價值產生與分配（EVG&D）',
      '稅務治理策略及國別稅務資訊',
      '反貪腐風險評估涵蓋比例及事件件數',
      '違反公平競爭法規案件數及罰款金額',
    ],
    keyDocs: ['已簽證財務報表', '稅務申報及繳納證明', '反貪腐風險評估報告'],
  },
  {
    keywords: ['氣候', 'TCFD', '第六章'],
    color: 'bg-cyan-50 border-cyan-100',
    textColor: 'text-cyan-700',
    iconColor: 'text-cyan-500',
    requiredContent: [
      '董事會對氣候風險與機會之監督方式（治理）',
      '短中長期氣候風險/機會及情境分析（策略）',
      '氣候風險如何整合入企業風險管理（風險管理）',
      '溫室氣體排放量及減碳目標達成進度（指標與目標）',
    ],
    keyDocs: ['氣候情境分析報告', '氣候風險登記冊', 'GHG盤查報告（可引用2.1章節）'],
  },
  {
    keywords: ['附錄', 'GRI內容索引', '第七章'],
    color: 'bg-slate-50 border-slate-100',
    textColor: 'text-slate-700',
    iconColor: 'text-slate-500',
    requiredContent: [
      'GRI準則揭露編號索引表（對照各章節頁碼）',
      'SASB產業標準對照（如適用）',
      'SDGs對應說明（聚焦3-5項核心目標）',
      '第三方確信聲明書（查驗機構、保證等級）',
    ],
    keyDocs: ['各章節GRI揭露編號彙整表', '第三方確信聲明書正本'],
  },
];

export default function ReportEditorPage() {
  const { reportId } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const showToast = useToast();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('outline');
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [expandedSections, setExpandedSections] = useState({});
  const [aiLoading, setAiLoading] = useState({});
  const [showChapterMenu, setShowChapterMenu] = useState(false);
  const [editTitle, setEditTitle] = useState(false);
  const [titleValue, setTitleValue] = useState('');
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiTarget, setAiTarget] = useState(null);
  const [showBenchmark, setShowBenchmark] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const [showChart, setShowChart] = useState(false);
  const [chartTarget, setChartTarget] = useState(null);
  const [showToolMenu, setShowToolMenu] = useState(false);
  const [globalCtx, setGlobalCtx] = useState(null);
  const [copied, setCopied] = useState(null);
  const [showLibrary, setShowLibrary] = useState(false);
  const [showModelLibrary, setShowModelLibrary] = useState(false);
  const [libraryTarget, setLibraryTarget] = useState(null);
  const [showExport, setShowExport] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [versions, setVersions] = useState([]);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [versionSaving, setVersionSaving] = useState(false);
  const [diffIds, setDiffIds] = useState([]);
  const [showDiff, setShowDiff] = useState(false);
  const [diffRows, setDiffRows] = useState([]);
  const [comments, setComments] = useState([]);
  const [commentTarget, setCommentTarget] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [commentSaving, setCommentSaving] = useState(false);
  const [backupInfo, setBackupInfo] = useState(null);
  const [evidenceTarget, setEvidenceTarget] = useState(null);
  const [evidenceLabel, setEvidenceLabel] = useState('');
  const [evidenceRef, setEvidenceRef] = useState('');
  const [evidenceSaving, setEvidenceSaving] = useState(false);
  const reportRef = useRef(null);
  const [pendingRestore, setPendingRestore] = useState(null);
  const [remoteUpdateAvailable, setRemoteUpdateAvailable] = useState(false);
  const [skippedSections, setSkippedSections] = useState([]);
  const [skippedDismissed, setSkippedDismissed] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showGap, setShowGap] = useState(false);
  const [gapResult, setGapResult] = useState('');
  const [gapLoading, setGapLoading] = useState(false);
  const [aiGenState, setAiGenState] = useState({ running: false, done: 0, total: 0, reused: 0 });
  const [zeroComputeState, setZeroComputeState] = useState({ running: false, done: 0, total: 0, reused: 0 });
  const [seedState, setSeedState] = useState({ running: false, done: 0, total: 0, reused: 0 });
  const [showFirstStepGuide, setShowFirstStepGuide] = useState(true);
  const saveTimeoutRef = useRef(null);
  const latestSaveRef = useRef(null);

  // 編輯器內嵌 modal 的 ESC 關閉（由上而下優先關閉最上層）
  const inlineModalOpen = showAIModal || !!evidenceTarget || !!commentTarget || showGap || showVersions || !!pendingRestore || showDiff;
  useModalDismiss(inlineModalOpen, () => {
    if (pendingRestore) setPendingRestore(null);
    else if (showDiff) setShowDiff(false);
    else if (showVersions) setShowVersions(false);
    else if (showGap) setShowGap(false);
    else if (evidenceTarget) setEvidenceTarget(null);
    else if (commentTarget) setCommentTarget(null);
    else if (showAIModal) setShowAIModal(false);
  });

  useEffect(() => {
    loadReport();
    loadCtx();
    setShowFirstStepGuide(true);
  }, [reportId]);

  // 協作同步：當其他使用者更新同一份報告時，提示重新載入（避免覆蓋本機編輯）
  useEffect(() => {
    if (!reportId) return;
    const unsub = db.subscribe('reports', (payload) => {
      const row = payload?.new ?? payload?.old;
      if (row && (row.id === reportId || row.id === reportId)) {
        if (payload.eventType === 'UPDATE') setRemoteUpdateAvailable(true);
      }
    });
    return () => { try { unsub(); } catch (e) {} };
  }, [reportId]);

  // 載入段落留言
  useEffect(() => {
    if (!reportId) return;
    let alive = true;
    listSectionComments(reportId).then(list => { if (alive) setComments(list); });
    return () => { alive = false; };
  }, [reportId]);

  const submitComment = async () => {
    if (!commentTarget || !commentText.trim() || commentSaving) return;
    setCommentSaving(true);
    const created = await addSectionComment({
      reportId,
      sectionId: commentTarget.id,
      sectionTitle: commentTarget.title,
      text: commentText,
      author: auth.getCurrentUser()?.email || '',
    });
    if (created) {
      setComments(prev => [created, ...prev]);
      setCommentText('');
    }
    setCommentSaving(false);
  };

  const removeComment = async (id) => {
    await deleteSectionComment(id);
    setComments(prev => prev.filter(c => c.id !== id));
  };

  const restoreBackup = () => {
    if (!backupInfo || !report) return;
    saveReport({
      ...report,
      title: backupInfo.title || report.title,
      chapters: backupInfo.chapters || report.chapters,
      status: backupInfo.status || report.status,
    });
    localStorage.removeItem(`omnioa:report-backup:${reportId}`);
    setBackupInfo(null);
  };

  const dismissBackup = () => {
    localStorage.removeItem(`omnioa:report-backup:${reportId}`);
    setBackupInfo(null);
  };

  // 將證據寫入稽核帳本（trust_ledger），取得帳本紀錄 id 以供追溯
  const sealEvidenceInLedger = async (ev, section) => {
    const record = createTrustRecord({
      category: '報告證據',
      label: ev.label,
      sourceOrigin: `${report?.title || '報告'}／${section?.title || ''}`,
      formula: '單據指紋 simpleHash(label|ref)',
      impactMetric: ev.ref || ev.label,
      docKey: `report:${reportId}:section:${section?.id || ''}`,
      payloadSummary: `${ev.ref}|${ev.fingerprint}`,
    });
    const saved = await insertTrustRecord(record);
    return saved?.id || null;
  };

  const addEvidence = async () => {
    if (!evidenceTarget || !evidenceLabel.trim() || evidenceSaving) return;
    const label = evidenceLabel.trim();
    const ref = evidenceRef.trim();
    const target = evidenceTarget;
    setEvidenceSaving(true);
    let entry = {
      id: generateId(),
      label,
      ref,
      fingerprint: simpleHash(`${label}|${ref}`),
      linkedAt: new Date().toISOString(),
      ledgerId: null,
    };
    try {
      entry.ledgerId = await sealEvidenceInLedger(entry, target);
    } catch (e) {
      console.error('sealEvidenceInLedger failed', e);
    }
    const next = [...(target.evidence || []), entry];
    updateSection(target.id, { evidence: next });
    setEvidenceTarget(prev => (prev ? { ...prev, evidence: next } : prev));
    setEvidenceLabel('');
    setEvidenceRef('');
    setEvidenceSaving(false);
    if (showToast) {
      if (entry.ledgerId) showToast('證據已加入並寫入稽核帳本', 'success');
      else showToast('證據已加入，但稽核帳本寫入失敗，可稍後重試', 'error');
    }
  };

  const retrySealEvidence = async (evId) => {
    if (!evidenceTarget || evidenceSaving) return;
    const target = evidenceTarget;
    const ev = (target.evidence || []).find(e => e.id === evId);
    if (!ev || ev.ledgerId) return;
    setEvidenceSaving(true);
    let ledgerId = null;
    try {
      ledgerId = await sealEvidenceInLedger(ev, target);
    } catch (e) {
      console.error('sealEvidenceInLedger failed', e);
    }
    if (ledgerId) {
      const next = (target.evidence || []).map(e => (e.id === evId ? { ...e, ledgerId } : e));
      updateSection(target.id, { evidence: next });
      setEvidenceTarget(prev => (prev ? { ...prev, evidence: next } : prev));
      if (showToast) showToast('證據已寫入稽核帳本', 'success');
    } else if (showToast) {
      showToast('稽核帳本寫入失敗，請稍後再試', 'error');
    }
    setEvidenceSaving(false);
  };

  const removeEvidence = (evId) => {
    if (!evidenceTarget) return;
    const next = (evidenceTarget.evidence || []).filter(e => e.id !== evId);
    updateSection(evidenceTarget.id, { evidence: next });
    setEvidenceTarget(prev => (prev ? { ...prev, evidence: next } : prev));
  };

  // 保留最新報告內容，供離開前同步備份使用
  useEffect(() => { reportRef.current = report; }, [report]);

  // 離開前自動備份：同步寫入 localStorage，並嘗試存入版本歷史作為雲端備份
  useEffect(() => {
    if (!reportId) return;
    const key = `omnioa:report-backup:${reportId}`;
    const backupLocal = () => {
      const r = reportRef.current;
      if (!r) return;
      const snapshot = { title: r.title || '', chapters: r.chapters || [], status: r.status || '', savedAt: new Date().toISOString() };
      try { localStorage.setItem(key, JSON.stringify(snapshot)); } catch (e) {}
    };
    const backupCloud = () => {
      backupLocal();
      if (reportRef.current) saveReportVersion(reportId, reportRef.current).catch(() => {});
    };
    const onHide = () => { if (document.visibilityState === 'hidden') backupLocal(); };
    window.addEventListener('pagehide', backupCloud);
    window.addEventListener('beforeunload', backupLocal);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('pagehide', backupCloud);
      window.removeEventListener('beforeunload', backupLocal);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [reportId]);

  // 離開頁面時，立即寫入尚未觸發的延遲存檔，避免最後幾秒的編輯因快速離開而遺失
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
        if (latestSaveRef.current) {
          db.update('reports', reportId, latestSaveRef.current).catch(() => {});
        }
      }
    };
  }, [reportId]);

  // 首次建立報告（尚無任何已填段落）時，自動展開第一段，讓「寫出第一段」的入口立刻可見
  useEffect(() => {
    if (!report) return;
    const filled = (report.chapters || []).reduce((a, ch) => a + (ch.sections || []).filter(s => s.content && s.content.trim().length > 20).length, 0);
    if (filled === 0) {
      const firstSection = report.chapters?.[0]?.sections?.[0];
      if (firstSection) setExpandedSections(prev => ({ ...prev, [firstSection.id]: true }));
    }
  }, [report?.id]);

  const loadCtx = async () => {
    const c = await loadContext();
    setGlobalCtx(c);
  };

  const loadReport = async () => {
    try {
      const data = await db.get('reports', reportId);
      if (data) {
        setReport(data);
        setTitleValue(data.title);
        // 檢查離開前留下的本機備份，若比伺服器版本新且內容不同，提示可否還原
        try {
          const raw = localStorage.getItem(`omnioa:report-backup:${reportId}`);
          if (raw) {
            const b = JSON.parse(raw);
            const newer = b.savedAt && (!data.updatedAt || new Date(b.savedAt) > new Date(data.updatedAt));
            const different = JSON.stringify(b.chapters || []) !== JSON.stringify(data.chapters || []);
            if (newer && different) setBackupInfo(b);
          }
        } catch (e) {}
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const saveReport = async (updatedReport) => {
    setReport(updatedReport);
    const patch = { title: updatedReport.title, chapters: updatedReport.chapters, status: updatedReport.status };
    latestSaveRef.current = patch;
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      await db.update('reports', reportId, patch);
    }, 800);
  };

  const activeChapter = report?.chapters?.[activeChapterIdx];

  // 尚未填寫任何段落的「全新報告」——用於第一步引導
  const filledCount = (report?.chapters || []).reduce((a, ch) => a + (ch.sections || []).filter(s => s.content && s.content.trim().length > 20).length, 0);
  const isFreshReport = !!report && filledCount === 0;

  const toggleSection = (sId) => {
    setExpandedSections(prev => {
      const next = !prev[sId];
      if (next) {
        // 展開段落時，將其設為內容庫的插入目標
        const sec = report?.chapters?.flatMap(ch => ch.sections || []).find(s => s.id === sId);
        if (sec) setLibraryTarget({ sectionId: sId, section: sec });
      }
      return { ...prev, [sId]: next };
    });
  };

  const updateSection = (sectionId, updates) => {
    const updated = { ...report };
    updated.chapters = updated.chapters.map(ch => ({
      ...ch,
      sections: ch.sections.map(s => s.id === sectionId ? { ...s, ...updates } : s),
    }));
    saveReport(updated);
  };

  const addSection = () => {
    const updated = { ...report };
    const chIdx = activeChapterIdx;
    const sCount = updated.chapters[chIdx].sections.length + 1;
    const chNum = chIdx + 1;
    updated.chapters[chIdx].sections.push({
      id: generateId(),
      title: `${chNum}.${sCount} 新段落`,
      content: '',
      type: 'paragraph',
      charts: [],
    });
    saveReport(updated);
  };

  const deleteSection = (sectionId) => {
    const updated = { ...report };
    updated.chapters[activeChapterIdx].sections = updated.chapters[activeChapterIdx].sections.filter(
      s => s.id !== sectionId
    );
    saveReport(updated);
  };

  const addChapter = () => {
    const updated = { ...report };
    const num = updated.chapters.length + 1;
    updated.chapters.push({
      id: generateId(),
      title: `第${num}章：新章節`,
      sections: [
        {
          id: generateId(),
          title: `${num}.1 新段落`,
          content: '',
          type: 'paragraph',
          charts: [],
        },
      ],
    });
    setActiveChapterIdx(updated.chapters.length - 1);
    saveReport(updated);
    setShowChapterMenu(false);
  };

  const getContextInfo = () => {
    const ctxPrompt = buildContextPrompt(globalCtx);
    const chapterSummary = buildChapterSummary(report?.chapters);
    return ctxPrompt + chapterSummary;
  };

  const copyContent = (text, id) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  };

  const aiEditSection = async (sectionId, section) => {
    setAiLoading(prev => ({ ...prev, [sectionId]: true }));
    try {
      // 零算力優先：內容庫已有同段落內容時，直接重用，不呼叫 AI
      const cached = await listSnippets({ chapterTitle: activeChapter?.title });
      const hit = cached.find(m => snippetMatchesTarget(m, section) && (m.content || '').length > 40);
      if (hit) {
        if (section.type === 'bullets') {
          const bullets = (hit.content || '').split('\n').map(l => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
          updateSection(sectionId, { bullets, content: bullets.join('\n'), source: { type: 'library', at: Date.now() } });
        } else {
          updateSection(sectionId, { content: (hit.content || '').trim(), source: { type: 'library', at: Date.now() } });
        }
        setAiLoading(prev => ({ ...prev, [sectionId]: false }));
        return;
      }
      const contextInfo = getContextInfo();
      const prompt = section.type === 'bullets'
        ? `你是一個專業的ESG永續報告撰寫專家。請為以下段落標題生成3-5個重點項目（bullet points），標題：「${section.title}」。所屬章節：「${activeChapter?.title}」。請直接列出重點，每行一個，不需要編號或符號前綴。用繁體中文回答。${contextInfo}`
        : `你是一個專業的ESG永續報告撰寫專家。請為以下段落撰寫專業且詳盡的內容，約700-900字，包含背景、現況、具體數據或待補充標記、以及未來計畫。標題：「${section.title}」。所屬章節：「${activeChapter?.title}」。請直接撰寫內容，不需要重複標題。用繁體中文回答。${contextInfo}`;

      const result = await ai.run(prompt);
      const text = result.text || '';

      if (section.type === 'bullets') {
        const bullets = text.split('\n').map(l => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
        updateSection(sectionId, { bullets, content: bullets.join('\n'), source: { type: 'ai', at: Date.now() } });
      } else {
        updateSection(sectionId, { content: text.trim(), source: { type: 'ai', at: Date.now() } });
      }
      tagAndStoreSnippet({ content: text, chapterTitle: activeChapter?.title, sectionTitle: section.title, dataSource: 'ai_generated', reportId });
    } catch (e) {
      console.error(e);
    }
    setAiLoading(prev => ({ ...prev, [sectionId]: false }));
  };

  // 擴寫：在既有內容後追加更深入的分析與數據，幫助累積字數朝 280,000 字目標
  const aiExpandSection = async (sectionId, section) => {
    setAiLoading(prev => ({ ...prev, [sectionId]: true }));
    try {
      // 零算力優先：內容庫有可重用片段時，直接追加，不呼叫 AI
      const cached = await listSnippets({ chapterTitle: activeChapter?.title });
      const matches = cached.filter(m => snippetMatchesTarget(m, section) && m.content && m.content.trim().length > 40);
      if (matches.length > 0) {
        // 零算力：串接所有相符片段（OmniTag 標籤已內含於 content_library），不呼叫 AI
        const parts = matches.map(m => m.content.trim()).filter(t => t && t !== (section.content || '').trim());
        const merged = [section.content, ...parts].filter(Boolean).join('\n\n');
        updateSection(sectionId, { content: merged, source: { type: 'library', at: Date.now() } });
        setAiLoading(prev => ({ ...prev, [sectionId]: false }));
        return;
      }
      const contextInfo = getContextInfo();
      const prompt = `你是一個專業的ESG永續報告撰寫專家。段落標題：「${section.title}」。所屬章節：「${activeChapter?.title}」。
現有內容：${section.content || '（空）'}
請在不重複現有內容的前提下，追加約 600-800 字的深入分析，包含更多背景、量化數據或待補充標記、風險與機會、以及未來改善計畫。用繁體中文回答。直接輸出追加內容，不需要重複標題。${contextInfo}`;
      const result = await ai.run(prompt);
      const text = (result.text || '').trim();
      if (text) {
        const merged = section.content ? `${section.content}\n\n${text}` : text;
        updateSection(sectionId, { content: merged, source: { type: 'ai', at: Date.now() } });
        tagAndStoreSnippet({ content: text, chapterTitle: activeChapter?.title, sectionTitle: section.title, dataSource: 'ai_expanded', reportId });
      }
    } catch (e) {
      console.error(e);
    }
    setAiLoading(prev => ({ ...prev, [sectionId]: false }));
  };

  // 第一步引導：直接生成導論第一段
  const generateFirstSection = () => {
    const firstSection = report?.chapters?.[0]?.sections?.[0];
    if (firstSection && !aiLoading[firstSection.id]) {
      aiEditSection(firstSection.id, firstSection);
    }
  };

  const aiCoWrite = async (sectionId, section) => {
    setAiTarget({ sectionId, section });
    setShowAIModal(true);
  };

  const handleAICoWrite = async () => {
    if (!aiTarget || !aiPrompt.trim()) return;
    setShowAIModal(false);
    const { sectionId, section } = aiTarget;
    setAiLoading(prev => ({ ...prev, [sectionId]: true }));
    try {
      const contextInfo = getContextInfo();
      const prompt = `你是一個專業的ESG永續報告撰寫專家。段落標題：「${section.title}」。所屬章節：「${activeChapter?.title}」。
現有內容：${section.content || '（空）'}
用戶指示：${aiPrompt}
請根據用戶指示改寫或補充這個段落的內容。用繁體中文回答。直接輸出內容，不需要多餘的說明。${contextInfo}`;

      const result = await ai.run(prompt);
      const text = result.text || '';
      if (section.type === 'bullets') {
        const bullets = text.split('\n').map(l => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
        updateSection(sectionId, { bullets, content: bullets.join('\n'), source: { type: 'ai', at: Date.now() } });
      } else {
        updateSection(sectionId, { content: text.trim(), source: { type: 'ai', at: Date.now() } });
      }
      tagAndStoreSnippet({ content: text, chapterTitle: activeChapter?.title, sectionTitle: section.title, dataSource: 'ai_generated', reportId });
    } catch (e) {
      console.error(e);
    }
    setAiLoading(prev => ({ ...prev, [sectionId]: false }));
    setAiPrompt('');
    setAiTarget(null);
  };

  const aiGenerateFullDraft = async () => {
    if (!activeChapter) return;
    const chKey = `draft_${activeChapter.id}`;
    setAiLoading(prev => ({ ...prev, [chKey]: true }));
    try {
      const contextInfo = getContextInfo();
      const sectionTitles = activeChapter.sections.map(s => s.title).join('、');
      const prompt = `你是一個專業的ESG永續報告撰寫專家。請為以下章節撰寫完整的草稿內容。
章節：${activeChapter.title}
包含段落：${sectionTitles}

請為每個段落生成約150-200字的專業內容。用以下格式回覆：
[段落標題]
段落內容

用繁體中文回答。${contextInfo}`;

      const result = await ai.run(prompt);
      const text = result.text || '';

      const updated = { ...report };
      const sections = updated.chapters[activeChapterIdx].sections;
      sections.forEach(section => {
        const regex = new RegExp(`\\[?${section.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\]?\\s*\\n([\\s\\S]*?)(?=\\n\\[|$)`, 'i');
        const match = text.match(regex);
        if (match && match[1]) {
          section.content = match[1].trim();
        }
      });

      if (sections.every(s => !s.content)) {
        sections[0].content = text.trim();
      }

      saveReport(updated);
      sections.forEach(s => {
        if (s.content) tagAndStoreSnippet({ content: s.content, chapterTitle: activeChapter?.title, sectionTitle: s.title, dataSource: 'ai_generated', reportId });
      });
    } catch (e) {
      console.error(e);
    }
    setAiLoading(prev => ({ ...prev, [chKey]: false }));
  };

  // 一鍵異步生成全篇：逐段檢查智慧內容庫（萬能基地）零算力重用既有內容，
  // 沒有可重用內容才呼叫 AI 生成，每完成一段即時保存，並於完成後封印 5T 溯源紀錄。
  const aiGenerateFullReport = async () => {
    if (!report || aiGenState.running) return;
    const targets = [];
    report.chapters.forEach((ch, chIdx) => {
      ch.sections.forEach(s => {
        const c = (s.content || '').trim();
        const isEmpty = !c || c.length < 20 || c.startsWith('待補充');
        if (isEmpty) targets.push({ chIdx, chapter: ch, section: s });
      });
    });
    if (targets.length === 0) return;
    setAiGenState({ running: true, done: 0, total: targets.length, reused: 0 });
    const contextInfo = getContextInfo();
    let working = JSON.parse(JSON.stringify(report));
    let reusedCount = 0;
    let failedCount = 0;
    for (let i = 0; i < targets.length; i++) {
      const { chIdx, chapter, section } = targets[i];
      try {
        const matches = await listSnippets({ chapterTitle: chapter.title });
        const hit = matches.find(m => snippetMatchesTarget(m, section) && (m.content || '').length > 40);
        let text;
        if (hit) {
          text = hit.content;
          reusedCount++;
        } else {
          const prompt = `你是一個專業的ESG永續報告撰寫專家。請為以下段落撰寫專業且詳盡的內容，約700-900字，可適度引用具體數據（若無真實數據，請以「[待補充：說明需要的數據]」標示）。\n標題：「${section.title}」${section.griRef ? `（對應揭露編號：${section.griRef}）` : ''}\n所屬章節：「${chapter.title}」\n請直接撰寫內容，不需要重複標題。用繁體中文回答。${contextInfo}`;
          const result = await ai.run(prompt);
          text = (result.text || '').trim();
          if (text) tagAndStoreSnippet({ content: text, chapterTitle: chapter.title, sectionTitle: section.title, dataSource: 'ai_generated', reportId });
        }
        if (text) {
          working.chapters[chIdx].sections = working.chapters[chIdx].sections.map(s =>
            s.id === section.id ? { ...s, content: text, ...(s.type === 'bullets' ? { bullets: text.split('\n').filter(Boolean) } : {}) } : s
          );
          setReport({ ...working });
          await db.update('reports', reportId, { chapters: working.chapters }).catch(() => {});
        }
      } catch (e) {
        console.error('aiGenerateFullReport section failed', section.title, e);
        failedCount++;
      }
      setAiGenState(prev => ({ ...prev, done: i + 1, reused: reusedCount }));
    }
    if (showToast) {
      if (failedCount > 0) showToast(`生成完成，但 ${failedCount} 段失敗（可能 Edge Function 未部署）`, 'error');
      else showToast(`生成完成：${targets.length} 段，其中 ${reusedCount} 段零算力重用`, 'success');
    }
    try {
      const totalChars = working.chapters.reduce((a, ch) => a + ch.sections.reduce((b, s) => b + (s.content?.length || 0), 0), 0);
      const record = createTrustRecord({
        category: '全篇生成',
        label: `AI 全篇異步生成（${report.title}）`,
        sourceOrigin: 'AI助手＋智慧內容庫零算力重用',
        formula: `共處理 ${targets.length} 段落，其中 ${reusedCount} 段零算力重用既有內容庫資料，其餘由 AI 生成`,
        impactMetric: `全篇累積 ${totalChars.toLocaleString()} 字`,
        docKey: `full_gen_${reportId}_${Date.now()}`,
      });
      await insertTrustRecord(record);
    } catch (e) { /* ignore */ }
    setAiGenState(prev => ({ ...prev, running: false }));
  };

  // 一鍵將報告各段落的內容存入內容庫（OmniTag），供零算力組裝重用
  const seedLibraryFromReport = async () => {
    if (!report || seedState.running) return;
    const targets = [];
    report.chapters.forEach(ch => {
      (ch.sections || []).forEach(s => {
        if ((s.content || '').trim().length > 40) targets.push({ chapter: ch, section: s });
      });
    });
    if (targets.length === 0) return;
    setSeedState({ running: true, done: 0, total: targets.length, reused: 0 });
    let stored = 0;
    for (let i = 0; i < targets.length; i++) {
      const { chapter, section } = targets[i];
      try {
        const result = await tagAndStoreSnippet({ content: section.content, chapterTitle: chapter.title, sectionTitle: section.title, dataSource: 'user_input', reportId });
        if (result && !result.reused) stored++;
      } catch (e) {
        console.error('seedLibraryFromReport failed', section.title, e);
      }
      setSeedState(prev => ({ ...prev, done: i + 1, reused: stored }));
    }
    setSeedState(prev => ({ ...prev, running: false }));
    if (showToast) showToast(`${stored} 個段落新存入內容庫（OmniTag）`, 'success');
  };

  // AI 差距分析：比對 GRI 標準，列出缺漏揭露
  const runGapAnalysis = async () => {
    if (!report || gapLoading) return;
    setGapLoading(true);
    setShowGap(true);
    setGapResult('');
    try {
      const outline = (report.chapters || []).map(ch => `${ch.title}: ${(ch.sections || []).map(s => `${s.title}(${s.griRef || ''})`).join('、')}`).join('\n');
      const filled = (report.chapters || []).flatMap(ch => (ch.sections || []).filter(s => (s.content || '').trim().length > 20).map(s => s.title)).join('、');
      const prompt = `你是一個 ESG 報告審查專家。以下是報告章節與 GRI 揭露編號：\n${outline}\n\n已填寫段落：${filled || '（無）'}\n\n請比對 GRI Standards 2021，列出本報告尚未涵蓋或缺漏的揭露項目（每個一行，含 GRI 編號與建議章節），並給出 3 項優先補強建議。用繁體中文回答。`;
      const result = await ai.run(prompt);
      setGapResult((result.text || '').trim());
    } catch (e) {
      console.error(e);
      setGapResult('分析失敗，請稍後再試。');
    }
    setGapLoading(false);
  };

  // 零算力全篇組裝：僅使用內容庫（OmniTag 標籤）重用既有片段，不呼叫 AI，朝 280,000 字目標累積
  const zeroComputeFullReport = async () => {
    if (!report || zeroComputeState.running) return;
    const total = report.chapters.reduce((a, ch) => a + (ch.sections || []).length, 0);
    setZeroComputeState({ running: true, done: 0, total, reused: 0 });
    // 先依章節蒐集內容庫片段（OmniTag），再交由純函式 assembleZeroCompute 組裝
    const snippetsByChapter = {};
    for (const ch of report.chapters) {
      try { snippetsByChapter[ch.title] = await listSnippets({ chapterTitle: ch.title }); }
      catch (e) { snippetsByChapter[ch.title] = []; }
    }
    const { working, skipped, reusedCount, totalChars } = assembleZeroCompute(report, snippetsByChapter);
    setReport({ ...working });
    await db.update('reports', reportId, { chapters: working.chapters }).catch(() => {});
    setSkippedSections(skipped);
    setSkippedDismissed(false);
    setZeroComputeState(prev => ({ ...prev, done: total, reused: reusedCount }));
    try {
      const record = createTrustRecord({
        category: '零算力全篇組裝',
        label: `內容庫零算力組裝（${report.title}）`,
        sourceOrigin: '智慧內容庫 OmniTag 重用',
        formula: `共處理 ${targets.length} 段落，其中 ${reusedCount} 段由內容庫零算力重用，${skipped.length} 段待補充`,
        impactMetric: `全篇累積 ${totalChars.toLocaleString()} 字；待補充：${skipped.slice(0, 5).join('、')}${skipped.length > 5 ? ' 等' : ''}`,
        docKey: `zero_compute_${reportId}_${Date.now()}`,
      });
      await insertTrustRecord(record);
    } catch (e) { /* ignore */ }
    setZeroComputeState(prev => ({ ...prev, running: false }));
  };

  // Insert a reused snippet from the content library into a target section — no AI call
  const handleLibraryInsert = (content) => {
    if (!libraryTarget) {
      // 無插入目標時，複製到剪貼簿供手動貼上
      navigator.clipboard.writeText(content).catch(() => {});
      if (showToast) showToast('已複製到剪貼簿，請貼到目標段落', 'success');
      return;
    }
    const existing = libraryTarget.section.content || '';
    const merged = existing ? `${existing}\n\n${content}` : content;
    updateSection(libraryTarget.sectionId, { content: merged, source: { type: 'library', at: Date.now() } });
  };

  // Benchmark insert handler
  const handleBenchmarkInsert = ({ type, content, bullets }) => {
    if (!activeChapter) return;
    const updated = { ...report };
    const newSection = {
      id: generateId(),
      title: '標竿比較分析',
      content: content,
      type: type,
      charts: [],
      source: { type: 'benchmark', at: Date.now() },
    };
    if (bullets) newSection.bullets = bullets;
    updated.chapters[activeChapterIdx].sections.push(newSection);
    saveReport(updated);
    setShowBenchmark(false);
  };

  // Chart insert handler
  const handleChartInsert = (chart) => {
    if (!activeChapter) return;
    const updated = { ...report };
    if (chartTarget) {
      // Insert into specific section
      updated.chapters = updated.chapters.map(ch => ({
        ...ch,
        sections: ch.sections.map(s => {
          if (s.id === chartTarget) {
            return { ...s, charts: [...(s.charts || []), chart] };
          }
          return s;
        }),
      }));
    } else {
      // Create new section with chart
      updated.chapters[activeChapterIdx].sections.push({
        id: generateId(),
        title: chart.title || '數據圖表',
        content: `${chart.title}\n資料來源：${chart.source || ''}`,
        type: 'paragraph',
        charts: [chart],
        source: { type: 'chart', at: Date.now() },
      });
    }
    saveReport(updated);
    setChartTarget(null);
  };

  // Navigate to section from context panel
  const handleNavigateToSection = (chapterIdx, sectionId) => {
    setActiveChapterIdx(chapterIdx);
    setActiveTab('outline');
    setExpandedSections(prev => ({ ...prev, [sectionId]: true }));
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-[rgb(var(--rgb-bg))]">
        <div className="w-10 h-10 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-[rgb(var(--rgb-bg))] p-6">
        <p className="text-gray-500 mb-4">找不到此報告</p>
        <button onClick={() => navigate('/')} className="text-primary font-medium">返回首頁</button>
      </div>
    );
  }

  const openVersionDiff = async () => {
    if (diffIds.length !== 2) return;
    const [a, b] = diffIds;
    const va = versions.find(v => v.id === a);
    const vb = versions.find(v => v.id === b);
    if (!va || !vb) return;
    // 較早的版本放左側
    const ordered = [va, vb].sort((x, y) => new Date(x.savedAt) - new Date(y.savedAt));
    const snapA = await getReportVersion(ordered[0].id);
    const snapB = await getReportVersion(ordered[1].id);
    const sectionsA = (snapA?.chapters || []).flatMap(ch => (ch.sections || []).map(s => ({ chapter: ch.title, title: s.title, content: s.content || '' })));
    const sectionsB = (snapB?.chapters || []).flatMap(ch => (ch.sections || []).map(s => ({ chapter: ch.title, title: s.title, content: s.content || '' })));
    const titles = Array.from(new Set([...sectionsA.map(s => s.title), ...sectionsB.map(s => s.title)]));
    const rows = titles.map(title => {
      const la = sectionsA.find(s => s.title === title);
      const rb = sectionsB.find(s => s.title === title);
      const left = la?.content || '';
      const right = rb?.content || '';
      return { title, left, right, changed: left.trim() !== right.trim() };
    }).filter(r => r.changed);
    setDiffRows(rows);
    setShowDiff(true);
  };

  const activeProgress = aiGenState.running
    ? { state: aiGenState, label: '全篇異步生成中…' }
    : zeroComputeState.running
      ? { state: zeroComputeState, label: '零算力全篇組裝中…' }
      : seedState.running
        ? { state: seedState, label: '存入內容庫中…' }
        : null;

  return (
    <div className="h-full flex flex-col bg-[rgb(var(--rgb-bg))]">
      {/* Header */}
      <div className="pt-[env(safe-area-inset-top)] bg-gradient-to-br from-primary via-secondary to-emerald-600 relative overflow-visible flex-shrink-0">
        <div className="absolute top-0 left-0 w-20 h-20 opacity-15">
          <svg viewBox="0 0 100 100" fill="white"><path d="M10,80 Q30,20 80,10 Q60,40 50,60 Q40,40 10,80Z" /></svg>
        </div>

        <div className="flex items-center gap-3 px-4 pt-3 pb-2">
          <button onClick={() => navigate(-1)} className="w-10 h-10 flex items-center justify-center rounded-full bg-white/15 active:bg-white/25 transition-colors">
            <ArrowLeft className="text-white" size={20} />
          </button>
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <BookOpen className="text-emerald-200 flex-shrink-0" size={18} />
            <span className="text-white font-display font-bold text-base truncate">ESG GO</span>
          </div>
          {/* Quick tool buttons */}
          <button
            onClick={() => setShowContext(true)}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/15 active:bg-white/25"
          >
            <Globe2 className="text-white" size={16} />
          </button>
          <button
            onClick={() => setShowBenchmark(true)}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/15 active:bg-white/25"
          >
            <TrendingUp className="text-white" size={16} />
          </button>
          <button
            onClick={() => setShowLibrary(true)}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/15 active:bg-white/25"
            title="智慧內容庫"
          >
            <Library className="text-white" size={16} />
          </button>
          <button
            onClick={() => setShowModelLibrary(true)}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/15 active:bg-white/25"
            title="楷模報告圖書館"
          >
            <BookMarked className="text-white" size={16} />
          </button>
          <button
            onClick={aiGenerateFullReport}
            disabled={aiGenState.running || zeroComputeState.running || seedState.running}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/15 active:bg-white/25 disabled:opacity-60"
            title="一鍵異步生成全篇報告"
          >
            {aiGenState.running ? <Loader2 className="text-white animate-spin" size={16} /> : <Rocket className="text-white" size={16} />}
          </button>
          <button
            onClick={() => setShowExport(true)}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/15 active:bg-white/25"
            title="匯出報告（PDF / Word）"
          >
            <Download className="text-white" size={16} />
          </button>
          <div className="relative">
            <button
              onClick={() => setShowMoreMenu(v => !v)}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white/15 active:bg-white/25"
              title="更多"
            >
              <MoreVertical className="text-white" size={16} />
            </button>
            {showMoreMenu && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setShowMoreMenu(false)} />
                <div className="absolute right-0 top-10 w-44 bg-white rounded-2xl shadow-xl z-30 py-1 animate-fade-in">
                <button
                  onClick={() => { setShowMoreMenu(false); runGapAnalysis(); }}
                  disabled={gapLoading}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  {gapLoading ? <Loader2 size={14} className="animate-spin" /> : <FileSearch size={14} />}
                  AI 差距分析
                </button>
                <button
                  onClick={() => { setShowMoreMenu(false); zeroComputeFullReport(); }}
                  disabled={aiGenState.running || zeroComputeState.running || seedState.running}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  {zeroComputeState.running ? <Loader2 size={14} className="animate-spin" /> : <Library size={14} />}
                  零算力全篇組裝
                </button>
                <button
                  onClick={() => { setShowMoreMenu(false); seedLibraryFromReport(); }}
                  disabled={aiGenState.running || zeroComputeState.running || seedState.running}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  {seedState.running ? <Loader2 size={14} className="animate-spin" /> : <Tag size={14} />}
                  存入內容庫
                </button>
                <button
                  onClick={async () => {
                    setShowMoreMenu(false);
                    setVersionSaving(true);
                    await saveReportVersion(reportId, report);
                    setVersionSaving(false);
                    setVersionsLoading(true);
                    const list = await listReportVersions(reportId);
                    setVersions(list);
                    setVersionsLoading(false);
                    setShowVersions(true);
                  }}
                  disabled={versionSaving}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  {versionSaving ? <Loader2 size={14} className="animate-spin" /> : <History size={14} />}
                  儲存版本
                </button>
              </div>
              </>
            )}
          </div>
        </div>

        {/* 離開前自動備份提示 */}
        {backupInfo && (
          <div className="px-4 py-2 bg-blue-50 border-b border-blue-100 flex items-center gap-2">
            <span className="text-[11px] text-blue-700 flex-1">
              發現離開前的自動備份（{backupInfo.savedAt ? new Date(backupInfo.savedAt).toLocaleString() : ''}），可選擇還原。
            </span>
            <button onClick={restoreBackup} className="text-[10px] font-bold text-white bg-primary px-2.5 py-1 rounded-lg active:scale-95">
              還原
            </button>
            <button onClick={dismissBackup} className="text-[10px] text-gray-500 px-1.5 py-1">
              忽略
            </button>
          </div>
        )}

        {/* 待補充段落提示 */}
        {skippedSections.length > 0 && !skippedDismissed && (
          <div className="px-4 py-2 bg-amber-50 border-b border-amber-100 relative">
            <button
              onClick={() => setSkippedDismissed(true)}
              className="absolute top-2 right-2 w-8 h-8 flex items-center justify-center rounded-full bg-amber-100 text-amber-700 active:bg-amber-200"
              aria-label="關閉"
            >
              <X size={12} />
            </button>
            <p className="text-[11px] text-amber-700 font-semibold mb-1 pr-6">以下段落尚無內容庫片段，請補入內容庫：</p>
            <p className="text-[10px] text-amber-600 leading-relaxed pr-6">{skippedSections.join('、')}</p>
          </div>
        )}

        {/* 協作同步提示 */}
        {remoteUpdateAvailable && (
          <div className="px-4 py-2 bg-amber-50 border-b border-amber-100 flex items-center gap-2">
            <span className="text-[11px] text-amber-700 flex-1">其他成員已更新此報告</span>
            <button
              onClick={() => { setRemoteUpdateAvailable(false); loadReport(); }}
              className="text-[10px] font-bold text-amber-700 px-2.5 py-1 rounded-lg bg-amber-100 active:bg-amber-200"
            >
              重新載入
            </button>
          </div>
        )}

        {/* Report Status */}
        {report && (
          <div className="px-4 pb-1 flex items-center gap-2">
            <button
              onClick={() => {
                const newStatus = report.status === 'completed' ? 'draft' : 'completed';
                saveReport({ ...report, status: newStatus });
              }}
              className={`text-[10px] px-2.5 py-1 rounded-full font-medium ${
                report.status === 'completed' ? 'bg-emerald-400/20 text-emerald-100' : 'bg-white/15 text-emerald-200'
              }`}
            >
              {report.status === 'completed' ? '✓ 已完成' : '● 草稿'}
            </button>
            <span className="text-[10px] px-2.5 py-1 rounded-full font-medium bg-white/10 text-emerald-200/80">
              全篇 {(report.chapters || []).reduce((a, ch) => a + (ch.sections || []).reduce((b, s) => b + (s.content?.length || 0), 0), 0).toLocaleString()} 字
            </span>
            <span className="text-[10px] px-2.5 py-1 rounded-full font-medium bg-white/10 text-emerald-200/80">
              完整度 {(() => {
                const secs = (report.chapters || []).flatMap(ch => ch.sections || []);
                const filled = secs.filter(s => (s.content || '').trim().length > 20).length;
                return secs.length ? Math.round((filled / secs.length) * 100) : 0;
              })()}%
            </span>
          </div>
        )}

        {/* Chapter Title */}
        <div className="px-4 pb-3 flex items-center gap-2">
          {editTitle ? (
            <div className="flex items-center gap-2 flex-1">
              <input
                value={titleValue}
                onChange={(e) => setTitleValue(e.target.value)}
                className="flex-1 bg-white/20 text-white placeholder-white/50 px-3 py-1.5 rounded-lg text-sm outline-none"
                autoFocus
              />
              <button
                onClick={() => {
                  const updated = { ...report, title: titleValue };
                  saveReport(updated);
                  setEditTitle(false);
                }}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-white/20"
              >
                <Check className="text-white" size={16} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 flex-1 min-w-0" onClick={() => setEditTitle(true)}>
              <div className="min-w-0">
                <p className="text-emerald-100 text-[10px]">{report.title}</p>
                <h2 className="text-white font-display font-bold text-base truncate">{activeChapter?.title}</h2>
              </div>
            </div>
          )}
          <div className="relative">
            <button
              onClick={() => setShowChapterMenu(!showChapterMenu)}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-white/15"
            >
              <ChevronDown className="text-white" size={16} />
            </button>
            {showChapterMenu && (
              <div className="card absolute right-0 top-10 w-56 shadow-xl z-30 py-2 animate-fade-in">
                {report.chapters.map((ch, idx) => (
                  <button
                    key={ch.id}
                    onClick={() => { setActiveChapterIdx(idx); setShowChapterMenu(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm ${idx === activeChapterIdx ? 'text-primary font-semibold bg-primary/5' : 'text-gray-700'}`}
                  >
                    {ch.title}
                  </button>
                ))}
                <div className="border-t border-gray-100 mt-1 pt-1">
                  <button onClick={addChapter} className="w-full text-left px-4 py-2.5 text-sm text-primary font-medium flex items-center gap-2">
                    <Plus size={16} /> 新增章節
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full-report generation progress banner */}
      {activeProgress && (
        <div className="bg-emerald-50 border-b border-emerald-100 px-4 py-2.5 flex-shrink-0 animate-fade-in">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1.5">
              <Loader2 size={12} className="animate-spin" /> {activeProgress.label}
            </span>
            <span className="text-[11px] font-bold text-emerald-600">{activeProgress.state.done}/{activeProgress.state.total}</span>
          </div>
          <div className="h-1.5 bg-emerald-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${activeProgress.state.total > 0 ? Math.round((activeProgress.state.done / activeProgress.state.total) * 100) : 0}%` }}
            />
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white flex border-b border-gray-100 shadow-sm flex-shrink-0">
        {[
          { key: 'outline', label: '大綱' },
          { key: 'draft', label: '草稿' },
          { key: 'ai-assist', label: 'AI 助手' },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 py-2.5 text-sm font-medium relative transition-colors ${
              activeTab === tab.key ? 'text-primary' : 'text-gray-400'
            }`}
          >
            {tab.label}
            {activeTab === tab.key && (
              <div className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-secondary rounded-full" />
            )}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto scrollbar-hide">
        <div className="px-4 pt-4 pb-24">
          {activeTab === 'outline' && activeChapter && (
            <div className="space-y-3">
              {isFreshReport && showFirstStepGuide && (
                <FirstStepGuide
                  onGenerate={generateFirstSection}
                  generating={!!aiLoading[report?.chapters?.[0]?.sections?.[0]?.id]}
                  onCollectData={() => navigate('/wizard')}
                  onDismiss={() => setShowFirstStepGuide(false)}
                />
              )}
              <ChapterHintBanner chapterTitle={activeChapter.title} navigate={navigate} />
              {activeChapter.sections.map((section, sIdx) => (
                <div
                  key={section.id}
                  className="card overflow-hidden animate-fade-in-up"
                  style={{ animationDelay: `${sIdx * 60}ms` }}
                >
                  <div className="p-4">
                    {/* Section Header */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <button
                        onClick={() => toggleSection(section.id)}
                        className="flex items-start gap-2 flex-1 text-left"
                      >
                        <ChevronRight
                          size={18}
                          className={`text-gray-400 mt-0.5 transition-transform ${expandedSections[section.id] ? 'rotate-90' : ''}`}
                        />
                        <div className="flex-1">
                        <h3 className="font-bold text-gray-800 text-[15px] leading-snug">{section.title}</h3>
                        {section.griRef && (
                          <span className="badge mt-1 text-[9px] bg-gray-100 text-gray-400 font-semibold">
                            {section.griRef}
                          </span>
                        )}
                        {section.source && SOURCE_META[section.source.type] && (
                          <span className={`badge mt-1 ml-1 text-[9px] font-semibold ${SOURCE_META[section.source.type].cls}`}>
                            來源 · {SOURCE_META[section.source.type].label}
                          </span>
                        )}
                      </div>
                      </button>
                      <button
                        onClick={() => { setCommentTarget(section); setCommentText(''); }}
                        className="relative w-7 h-7 flex items-center justify-center rounded-lg text-gray-300 hover:text-primary hover:bg-primary/10 transition-colors"
                        title="段落留言"
                      >
                        <MessageSquare size={14} />
                        {comments.filter(c => c.sectionId === section.id).length > 0 && (
                          <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-1 rounded-full bg-primary text-white text-[8px] font-bold flex items-center justify-center">
                            {comments.filter(c => c.sectionId === section.id).length}
                          </span>
                        )}
                      </button>
                      <button
                        onClick={() => deleteSection(section.id)}
                        className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-300 hover:text-red-400 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    {/* Content Preview */}
                    {section.content ? (
                      <div className="ml-6 relative group">
                        {section.type === 'bullets' && section.bullets?.length > 0 ? (
                          <ul className="space-y-1.5">
                            {section.bullets.map((b, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                                {b}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-gray-600 leading-relaxed line-clamp-3">
                            {section.content}
                          </p>
                        )}
                        <button
                          onClick={() => copyContent(section.content, section.id)}
                          className="absolute top-0 right-0 w-6 h-6 flex items-center justify-center rounded-md bg-gray-100/80 text-gray-400 active:text-primary"
                        >
                          {copied === section.id ? <CheckCircle2 size={12} className="text-green-500" /> : <Copy size={12} />}
                        </button>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-300 ml-6 italic">尚未撰寫內容...</p>
                    )}

                    {/* Charts */}
                    {(section.charts || []).length > 0 && (
                      <div className="ml-6 mt-3 space-y-2">
                        {section.charts.map((chart, ci) => (
                          <div key={ci} className="relative">
                            <ChartRenderer chart={chart} />
                            <button
                              onClick={() => {
                                const updated = { ...report };
                                updated.chapters = updated.chapters.map(ch => ({
                                  ...ch,
                                  sections: ch.sections.map(s => {
                                    if (s.id === section.id) {
                                      return { ...s, charts: (s.charts || []).filter((_, idx) => idx !== ci) };
                                    }
                                    return s;
                                  }),
                                }));
                                saveReport(updated);
                              }}
                              className="absolute top-2 right-2 w-6 h-6 bg-white/80 rounded-full flex items-center justify-center shadow-sm"
                            >
                              <X size={12} className="text-gray-500" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Expanded Edit Area */}
                    {expandedSections[section.id] && (
                      <div className="mt-3 ml-6 animate-fade-in">
                        <input
                          value={section.title}
                          onChange={(e) => updateSection(section.id, { title: e.target.value })}
                          className="w-full text-sm font-semibold text-gray-800 bg-gray-50 rounded-lg px-3 py-2 mb-2 outline-none focus:ring-2 focus:ring-primary/20"
                        />

                        <div className="flex gap-2 mb-2">
                          <button
                            onClick={() => updateSection(section.id, { type: 'paragraph' })}
                            className={`text-xs px-3 py-1 rounded-full ${section.type === 'paragraph' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500'}`}
                          >
                            段落
                          </button>
                          <button
                            onClick={() => updateSection(section.id, { type: 'bullets', bullets: section.content ? section.content.split('\n').filter(Boolean) : [] })}
                            className={`text-xs px-3 py-1 rounded-full ${section.type === 'bullets' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500'}`}
                          >
                            重點列表
                          </button>
                        </div>

                        <textarea
                          value={section.content}
                          onChange={(e) => updateSection(section.id, {
                            content: e.target.value,
                            ...(section.type === 'bullets' ? { bullets: e.target.value.split('\n').filter(Boolean) } : {})
                          })}
                          rows={8}
                          className="w-full text-sm text-gray-700 bg-gray-50 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/20 resize-y"
                          placeholder="在此撰寫內容...&#10;使用 [待補寫] 或 [待回填] 標記需要補充的位置"
                        />
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex items-center justify-end gap-1.5 mt-3 flex-wrap">
                      <button
                        onClick={() => { setEvidenceTarget(section); setEvidenceLabel(''); setEvidenceRef(''); }}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-blue-50 text-blue-600 text-[11px] font-medium active:scale-95 transition-transform"
                      >
                        <Paperclip size={12} />
                        證據{(section.evidence || []).length > 0 ? ` (${section.evidence.length})` : ''}
                      </button>
                      <button
                        onClick={() => { setChartTarget(section.id); setShowChart(true); }}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-amber-50 text-amber-600 text-[11px] font-medium active:scale-95 transition-transform"
                      >
                        <BarChart3 size={12} />
                        圖表
                      </button>
                      <button
                        onClick={() => aiCoWrite(section.id, section)}
                        disabled={aiLoading[section.id]}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-secondary/10 text-secondary text-[11px] font-medium active:scale-95 transition-transform disabled:opacity-50"
                      >
                        <Sparkles size={12} />
                        共寫
                      </button>
                      <button
                        onClick={() => aiEditSection(section.id, section)}
                        disabled={aiLoading[section.id]}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-primary text-white text-[11px] font-medium active:scale-95 transition-transform disabled:opacity-50"
                      >
                        {aiLoading[section.id] ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <Wand2 size={12} />
                        )}
                        AI 生成
                      </button>
                      <button
                        onClick={() => aiExpandSection(section.id, section)}
                        disabled={aiLoading[section.id]}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-cyan-50 text-cyan-700 text-[11px] font-medium active:scale-95 transition-transform disabled:opacity-50"
                      >
                        {aiLoading[section.id] ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <Plus size={12} />
                        )}
                        擴寫
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              <button
                onClick={addSection}
                className="w-full bg-white/60 border-2 border-dashed border-gray-200 rounded-2xl py-4 text-gray-400 text-sm font-medium flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
              >
                <Plus size={18} />
                新增段落
              </button>
            </div>
          )}

          {activeTab === 'draft' && activeChapter && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display text-lg font-bold text-gray-800">{activeChapter.title}</h2>
                <button
                  onClick={aiGenerateFullDraft}
                  disabled={aiLoading[`draft_${activeChapter.id}`]}
                  className="btn-primary flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold shadow-md shadow-primary/20 active:scale-95 transition-transform disabled:opacity-50"
                >
                  {aiLoading[`draft_${activeChapter.id}`] ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Sparkles size={14} />
                  )}
                  AI 草稿
                </button>
              </div>

              {activeChapter.sections.map((section, sIdx) => (
                <div key={section.id} className="card p-4 animate-fade-in-up" style={{ animationDelay: `${sIdx * 60}ms` }}>
                  <h3 className="font-bold text-gray-800 text-sm mb-2">{section.title}</h3>
                  <textarea
                    value={section.content}
                    onChange={(e) => updateSection(section.id, {
                      content: e.target.value,
                      ...(section.type === 'bullets' ? { bullets: e.target.value.split('\n').filter(Boolean) } : {})
                    })}
                    rows={8}
                    className="w-full text-sm text-gray-700 bg-gray-50 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-primary/20 resize-y leading-relaxed"
                    placeholder="撰寫或使用 AI 生成草稿..."
                  />
                  {/* Charts in draft view */}
                  {(section.charts || []).length > 0 && (
                    <div className="mt-3 space-y-2">
                      {section.charts.map((chart, ci) => (
                        <ChartRenderer key={ci} chart={chart} />
                      ))}
                    </div>
                  )}
                  {/* Add chart button */}
                  <button
                    onClick={() => { setChartTarget(section.id); setShowChart(true); }}
                    className="mt-2 flex items-center gap-1 text-xs text-amber-600 font-medium active:scale-95"
                  >
                    <BarChart3 size={14} />
                    新增圖表
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'ai-assist' && (
            <AIAssistTab report={report} activeChapter={activeChapter} onUpdate={saveReport} chapterIdx={activeChapterIdx} globalCtx={globalCtx} />
          )}
        </div>
      </div>

      {/* Bottom Toolbar */}
      <div className="bg-white border-t border-gray-100 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] flex items-center gap-1 justify-around flex-shrink-0 relative">
        <button
          onClick={() => setShowBenchmark(true)}
          className="flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg text-gray-500 active:bg-gray-50 transition-colors"
        >
          <TrendingUp size={18} />
          <span className="text-[9px] font-medium">標竿</span>
        </button>
        <button
          onClick={() => setShowContext(true)}
          className="flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg text-gray-500 active:bg-gray-50 transition-colors"
        >
          <Globe2 size={18} />
          <span className="text-[9px] font-medium">上下文</span>
        </button>
        <button
          onClick={() => { setChartTarget(null); setShowChart(true); }}
          className="flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg text-gray-500 active:bg-gray-50 transition-colors"
        >
          <BarChart3 size={18} />
          <span className="text-[9px] font-medium">圖表</span>
        </button>
        <button
          onClick={addSection}
          className="flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg text-gray-500 active:bg-gray-50 transition-colors"
        >
          <Plus size={18} />
          <span className="text-[9px] font-medium">段落</span>
        </button>
        <button
          onClick={() => navigate('/wizard')}
          className="flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg text-gray-500 active:bg-gray-50 transition-colors"
        >
          <ClipboardList size={18} />
          <span className="text-[9px] font-medium">單據</span>
        </button>
        <button
          onClick={() => setActiveTab('ai-assist')}
          className="flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg text-primary active:bg-primary/5 transition-colors"
        >
          <Sparkles size={18} />
          <span className="text-[9px] font-medium">AI</span>
        </button>
      </div>

      {/* AI Co-Write Modal */}
      {showAIModal && (
        <div
          className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center"
          style={{ height: 'var(--visual-height, 100dvh)' }}
          onClick={() => setShowAIModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="AI 共寫助手"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md mx-3 bg-white rounded-3xl p-5 animate-scale-in overflow-y-auto"
            style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-gray-800">AI 共寫助手</h3>
              <button onClick={() => setShowAIModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100">
                <X size={16} className="text-gray-500" />
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-3">
              告訴 AI 您想要怎麼修改段落「{aiTarget?.section?.title}」
            </p>
            <textarea
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              rows={3}
              className="w-full bg-gray-50 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 resize-y"
              placeholder="例如：加入更多關於碳排放數據的內容..."
              autoFocus
            />
            <button
              onClick={handleAICoWrite}
              disabled={!aiPrompt.trim()}
              className="btn-primary w-full mt-4 py-3 font-semibold rounded-xl active:scale-[0.98] transition-transform disabled:opacity-50"
            >
              開始 AI 共寫
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      <BenchmarkModal
        visible={showBenchmark}
        onClose={() => setShowBenchmark(false)}
        onInsert={handleBenchmarkInsert}
        chapterTitle={activeChapter?.title}
      />
      <ContentLibraryModal
        open={showLibrary}
        onClose={() => setShowLibrary(false)}
        onInsert={handleLibraryInsert}
        currentChapterTitle={activeChapter?.title}
      />
      <ModelReportLibraryModal
        open={showModelLibrary}
        onClose={() => setShowModelLibrary(false)}
      />
      <GlobalContextPanel
        visible={showContext}
        onClose={() => { setShowContext(false); loadCtx(); }}
        chapters={report?.chapters}
        onNavigateToSection={handleNavigateToSection}
      />
      <ChartModal
        visible={showChart}
        onClose={() => { setShowChart(false); setChartTarget(null); }}
        onInsertChart={handleChartInsert}
        sectionTitle={chartTarget ? activeChapter?.sections?.find(s => s.id === chartTarget)?.title : activeChapter?.title}
      />
      <ExportModal
        visible={showExport}
        onClose={() => setShowExport(false)}
        report={report}
        globalCtx={globalCtx}
      />

      {/* 證據追溯連結 */}
      {evidenceTarget && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center" style={{ height: 'var(--visual-height, 100dvh)' }} onClick={() => setEvidenceTarget(null)} role="dialog" aria-modal="true" aria-label="證據追溯連結">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md mx-3 bg-white rounded-3xl overflow-hidden animate-scale-in" style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}>
            <div className="px-4 pt-4 pb-3 border-b border-gray-100 flex items-center gap-2">
              <Paperclip size={18} className="text-primary" />
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-gray-800 text-sm truncate">證據追溯連結</h3>
                <p className="text-[10px] text-gray-400 truncate">{evidenceTarget.title}</p>
              </div>
              <button onClick={() => setEvidenceTarget(null)} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100">
                <X size={16} className="text-gray-500" />
              </button>
            </div>
            <div className="overflow-y-auto px-4 py-3 space-y-2" style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 14rem)' }}>
              {(evidenceTarget.evidence || []).length === 0 && (
                <p className="text-center text-xs text-gray-400 py-4">尚無連結的原始單據</p>
              )}
              {(evidenceTarget.evidence || []).map(ev => (
                <div key={ev.id} className="bg-gray-50 rounded-2xl p-3 border border-gray-100">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-gray-800 truncate">{ev.label}</p>
                      {ev.ref && <p className="text-[10px] text-gray-500 truncate">{ev.ref}</p>}
                    </div>
                    <button onClick={() => removeEvidence(ev.id)} className="text-[9px] text-gray-300 hover:text-red-400 flex-shrink-0">
                      刪除
                    </button>
                  </div>
                  <div className="flex items-center gap-1 mt-2 text-[9px] text-gray-400">
                    <Fingerprint size={11} className="text-primary" />
                    <span className="font-mono truncate">{ev.fingerprint}</span>
                  </div>
                  {ev.linkedAt && (
                    <p className="text-[9px] text-gray-300 mt-0.5">{new Date(ev.linkedAt).toLocaleString()}</p>
                  )}
                  {ev.ledgerId ? (
                    <p className="flex items-center gap-1 mt-1.5 text-[9px] text-emerald-600">
                      <ShieldCheck size={10} /> 已寫入稽核帳本
                    </p>
                  ) : (
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-[9px] text-amber-600">未寫入稽核帳本</span>
                      <button
                        onClick={() => retrySealEvidence(ev.id)}
                        disabled={evidenceSaving}
                        className="text-[9px] text-primary font-semibold disabled:opacity-50"
                      >
                        重試
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="px-4 py-3 border-t border-gray-100 space-y-2">
              <input
                value={evidenceLabel}
                onChange={(e) => setEvidenceLabel(e.target.value)}
                placeholder="單據名稱（必填），如：2025 年台電電費單"
                className="w-full text-xs bg-gray-50 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-primary/20"
              />
              <input
                value={evidenceRef}
                onChange={(e) => setEvidenceRef(e.target.value)}
                placeholder="單據編號、檔案路徑或連結（選填）"
                className="w-full text-xs bg-gray-50 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-primary/20"
              />
              <button
                onClick={addEvidence}
                disabled={!evidenceLabel.trim() || evidenceSaving}
                className="w-full h-9 rounded-xl bg-primary text-white text-xs font-bold active:scale-95 disabled:opacity-50"
              >
                {evidenceSaving ? '寫入稽核帳本中…' : '新增並記錄指紋'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 段落留言 */}
      {commentTarget && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center" style={{ height: 'var(--visual-height, 100dvh)' }} onClick={() => setCommentTarget(null)} role="dialog" aria-modal="true" aria-label="段落留言">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md mx-3 bg-white rounded-3xl overflow-hidden animate-scale-in" style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}>
            <div className="px-4 pt-4 pb-3 border-b border-gray-100 flex items-center gap-2">
              <MessageSquare size={18} className="text-primary" />
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-gray-800 text-sm truncate">段落留言</h3>
                <p className="text-[10px] text-gray-400 truncate">{commentTarget.title}</p>
              </div>
              <button onClick={() => setCommentTarget(null)} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100">
                <X size={16} className="text-gray-500" />
              </button>
            </div>
            <div className="overflow-y-auto px-4 py-3 space-y-2" style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 12rem)' }}>
              {comments.filter(c => c.sectionId === commentTarget.id).length === 0 && (
                <p className="text-center text-xs text-gray-400 py-4">尚無留言</p>
              )}
              {comments.filter(c => c.sectionId === commentTarget.id).map(c => (
                <div key={c.id} className="bg-gray-50 rounded-2xl p-3 border border-gray-100">
                  <p className="text-xs text-gray-700 whitespace-pre-wrap leading-relaxed">{c.text}</p>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[9px] text-gray-400">
                      {c.author || '匿名'} · {c.createdAt ? new Date(c.createdAt).toLocaleString() : ''}
                    </span>
                    <button onClick={() => removeComment(c.id)} className="text-[9px] text-gray-300 hover:text-red-400">
                      刪除
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="px-4 py-3 border-t border-gray-100 flex items-end gap-2">
              <textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="新增留言…"
                rows={2}
                className="flex-1 text-xs bg-gray-50 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-primary/20 resize-none"
              />
              <button
                onClick={submitComment}
                disabled={commentSaving || !commentText.trim()}
                className="flex items-center justify-center h-9 min-w-[56px] px-3 rounded-xl bg-primary text-white text-xs font-bold active:scale-95 disabled:opacity-50"
              >
                {commentSaving ? <Loader2 size={14} className="animate-spin" /> : '送出'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI 差距分析 */}
      {showGap && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center" style={{ height: 'var(--visual-height, 100dvh)' }} onClick={() => setShowGap(false)} role="dialog" aria-modal="true" aria-label="AI 差距分析">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md mx-3 bg-white rounded-3xl overflow-hidden animate-scale-in" style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}>
            <div className="px-4 pt-4 pb-3 border-b border-gray-100 flex items-center gap-2">
              <FileSearch size={18} className="text-primary" />
              <h3 className="font-bold text-gray-800 text-sm flex-1">AI 差距分析</h3>
              <button onClick={() => setShowGap(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100">
                <X size={16} className="text-gray-500" />
              </button>
            </div>
            <div className="overflow-y-auto px-4 py-3" style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 8rem)' }}>
              {gapLoading && <p className="text-center text-xs text-gray-400 py-6">分析中…</p>}
              {!gapLoading && <pre className="text-xs text-gray-700 whitespace-pre-wrap leading-relaxed">{gapResult}</pre>}
            </div>
          </div>
        </div>
      )}

      {/* 版本歷史 */}
      {pendingRestore && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center" style={{ height: 'var(--visual-height, 100dvh)' }} onClick={() => setPendingRestore(null)} role="dialog" aria-modal="true" aria-label="確認還原版本">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md mx-3 bg-white rounded-3xl p-5 animate-scale-in" style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}>
            <h3 className="font-bold text-gray-800 text-sm mb-2">確認還原版本</h3>
            <p className="text-xs text-gray-600 leading-relaxed mb-4">
              還原「{pendingRestore.title || '未命名報告'}」的版本將覆蓋目前報告內容，且無法復原。確定要繼續嗎？
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPendingRestore(null)}
                className="btn-secondary flex-1"
              >
                取消
              </button>
              <button
                onClick={async () => {
                  const snap = await getReportVersion(pendingRestore.id);
                  if (snap && snap.chapters) {
                    saveReport({ ...report, title: snap.title, chapters: snap.chapters, status: snap.status });
                  }
                  setPendingRestore(null);
                  setShowVersions(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-primary text-white text-xs font-bold active:scale-95"
              >
                確認還原
              </button>
            </div>
          </div>
        </div>
      )}

      {showVersions && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center" style={{ height: 'var(--visual-height, 100dvh)' }} onClick={() => setShowVersions(false)} role="dialog" aria-modal="true" aria-label="版本歷史">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md mx-3 bg-white rounded-3xl overflow-hidden animate-scale-in" style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}>
            <div className="px-4 pt-4 pb-3 border-b border-gray-100 flex items-center gap-2">
              <History size={18} className="text-primary" />
              <h3 className="font-bold text-gray-800 text-sm flex-1">版本歷史</h3>
              {diffIds.length === 2 && (
                <button
                  onClick={openVersionDiff}
                  className="text-[10px] font-bold text-white bg-primary px-2.5 py-1 rounded-lg active:scale-95"
                >
                  比較
                </button>
              )}
              <button onClick={() => setShowVersions(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100">
                <X size={16} className="text-gray-500" />
              </button>
            </div>
            <div className="overflow-y-auto px-4 py-3 space-y-2.5" style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 8rem)' }}>
              {versionsLoading && <p className="text-center text-xs text-gray-400 py-6">載入中…</p>}
              {!versionsLoading && versions.length === 0 && (
                <p className="text-center text-xs text-gray-400 py-6">尚無版本紀錄</p>
              )}
              {versions.map((v) => (
                <div key={v.id} className="bg-gray-50 rounded-2xl p-3 border border-gray-100">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs font-semibold text-gray-800 truncate">{v.title || '未命名報告'}</p>
                    <span className="text-[9px] text-gray-400">{v.savedAt ? new Date(v.savedAt).toLocaleString() : ''}</span>
                  </div>
                  <p className="text-[10px] text-gray-400 mb-2">狀態：{v.status || 'draft'} · {(v.chapters || []).length} 章</p>
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1 text-[10px] text-gray-500">
                      <input
                        type="checkbox"
                        checked={diffIds.includes(v.id)}
                        onChange={(e) => {
                          if (e.target.checked) setDiffIds(prev => prev.length >= 2 ? [prev[1], v.id] : [...prev, v.id]);
                          else setDiffIds(prev => prev.filter(id => id !== v.id));
                        }}
                      />
                      比較
                    </label>
                    <button
                      onClick={() => setPendingRestore(v)}
                      className="text-[10px] font-bold text-white bg-primary px-2.5 py-1 rounded-lg active:scale-95"
                    >
                      還原此版本
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 版本差異檢視（唯讀） */}
      {showDiff && (
        <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center" style={{ height: 'var(--visual-height, 100dvh)' }} onClick={() => setShowDiff(false)} role="dialog" aria-modal="true" aria-label="版本差異">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md mx-3 bg-white rounded-3xl overflow-hidden animate-scale-in" style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}>
            <div className="px-4 pt-4 pb-3 border-b border-gray-100 flex items-center gap-2">
              <History size={18} className="text-primary" />
              <h3 className="font-bold text-gray-800 text-sm flex-1">版本差異（{diffRows.length} 處變更）</h3>
              <button onClick={() => setShowDiff(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100">
                <X size={16} className="text-gray-500" />
              </button>
            </div>
            <div className="overflow-y-auto px-4 py-3 space-y-3" style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 8rem)' }}>
              {diffRows.length === 0 && <p className="text-center text-xs text-gray-400 py-6">兩個版本無差異</p>}
              {diffRows.map((r, i) => (
                <div key={i} className="bg-gray-50 rounded-2xl p-3 border border-gray-100">
                  <p className="text-xs font-bold text-gray-800 mb-2">{r.title}</p>
                  <div className="space-y-2">
                    <div>
                      <p className="text-[9px] text-gray-400 mb-0.5">舊版本</p>
                      <p className="text-[11px] text-gray-600 whitespace-pre-wrap leading-relaxed line-through opacity-70">{r.left || '（空）'}</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-gray-400 mb-0.5">新版本</p>
                      <p className="text-[11px] text-gray-700 whitespace-pre-wrap leading-relaxed">{r.right || '（空）'}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FirstStepGuide({ onGenerate, generating, onCollectData, onDismiss }) {
  return (
    <div className="relative rounded-2xl bg-gradient-to-br from-primary to-secondary p-4 shadow-md shadow-primary/15 overflow-hidden animate-fade-in">
      <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/10" />
      <div className="absolute right-8 top-10 w-12 h-12 rounded-full bg-white/5" />
      <button
        onClick={onDismiss}
        className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center rounded-full bg-white/15 text-white/70 active:bg-white/25"
      >
        <X size={14} />
      </button>
      <span className="badge text-[10px] font-bold bg-white/20 text-white mb-2">第一步</span>
      <p className="text-white font-bold text-sm mb-0.5">開始撰寫第一段</p>
      <p className="text-emerald-100/90 text-[11px] leading-snug mb-3">
        報告框架已就緒，你可以直接讓 AI 寫出導論第一段，或先收集數據讓內容更有憑據。
      </p>
      <div className="space-y-2">
        <button
          onClick={onGenerate}
          disabled={generating}
          className="w-full flex items-center justify-center gap-1.5 bg-white text-primary text-sm font-bold py-2.5 rounded-xl active:scale-[0.98] transition-transform disabled:opacity-60"
        >
          {generating ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />}
          {generating ? '生成中…' : 'AI 生成第一段'}
        </button>
        <button
          onClick={onCollectData}
          className="w-full flex items-center justify-center gap-1.5 bg-white/15 text-white text-sm font-semibold py-2.5 rounded-xl active:scale-[0.98] transition-transform"
        >
          <ClipboardList size={15} />
          先收集數據（套用真實數據，省算力）
        </button>
      </div>
    </div>
  );
}

function ChapterHintBanner({ chapterTitle, navigate }) {
  const [expanded, setExpanded] = useState(false);
  const hint = CHAPTER_SUBMIT_HINTS.find(h =>
    h.keywords.some(kw => chapterTitle?.includes(kw))
  );
  if (!hint) return null;

  return (
    <div className={`rounded-2xl border overflow-hidden ${hint.color} animate-fade-in`}>
      <button
        onClick={() => setExpanded(p => !p)}
        className="w-full px-4 py-3 flex items-center gap-2.5 text-left"
      >
        <Info size={16} className={hint.iconColor} />
        <span className={`flex-1 text-xs font-bold ${hint.textColor}`}>
          此章節應繳交內容提示
        </span>
        <ChevronDown size={14} className={`${hint.iconColor} transition-transform ${expanded ? 'rotate-180' : ''}`} />
      </button>
      {expanded && (
        <div className="px-4 pb-4 space-y-3 animate-fade-in">
          <div>
            <p className={`text-[10px] font-bold ${hint.textColor} mb-1.5 uppercase tracking-wide`}>必揭露項目</p>
            {hint.requiredContent.map((item, i) => (
              <div key={i} className="flex items-start gap-2 mb-1.5">
                <span className={`text-[11px] ${hint.iconColor} font-bold flex-shrink-0`}>·</span>
                <p className="text-[11px] text-gray-700 leading-snug">{item}</p>
              </div>
            ))}
          </div>
          <div>
            <p className={`text-[10px] font-bold ${hint.textColor} mb-1.5 uppercase tracking-wide`}>關鍵單據</p>
            <div className="flex flex-wrap gap-1.5">
              {hint.keyDocs.map((doc, i) => (
                <span key={i} className={`text-[10px] px-2 py-1 rounded-lg bg-white/80 ${hint.textColor} font-medium`}>
                  📄 {doc}
                </span>
              ))}
            </div>
          </div>
          <button
            onClick={() => navigate('/wizard')}
            className={`w-full text-xs font-bold ${hint.textColor} bg-white/70 py-2 rounded-xl active:opacity-70 flex items-center justify-center gap-1.5`}
          >
            <FileSearch size={14} />
            前往資料精靈查看完整單據清單
          </button>
        </div>
      )}
    </div>
  );
}

function AIAssistTab({ report, activeChapter, onUpdate, chapterIdx, globalCtx }) {
  const [messages, setMessages] = useState([
    { role: 'ai', text: '您好！我是您的永續報告 AI 助手。我已記住您的全域上下文資訊，可以幫助您：\n\n• 撰寫特定段落的內容\n• 提供 ESG 相關建議\n• 改善現有內容的品質\n• 產業標竿分析與策略建議\n• 數據分析和圖表建議\n• 檢查跨章節一致性\n\n請告訴我您需要什麼幫助？' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    try {
      const context = activeChapter
        ? `目前正在編輯的章節：${activeChapter.title}\n段落：${activeChapter.sections.map(s => `${s.title}${s.content ? '（已撰寫）' : '（待撰寫）'}`).join('、')}`
        : '（尚未選擇章節）';
      const ctxInfo = buildContextPrompt(globalCtx);

      const result = await ai.run(
        `你是一個專業的ESG永續報告撰寫助手。請用繁體中文回答。\n\n報告名稱：${report.title}\n${context}${ctxInfo}\n\n用戶問題：${userMsg}`
      );
      setMessages(prev => [...prev, { role: 'ai', text: result.text || '抱歉，我無法回答這個問題。' }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'ai', text: '抱歉，發生了錯誤，請稍後再試。' }]);
    }
    setLoading(false);
  };

  return (
    <div className="space-y-3">
      {messages.map((msg, i) => (
        <div
          key={i}
          className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}
        >
          <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
            msg.role === 'user'
              ? 'bg-primary text-white rounded-br-md'
              : 'bg-white text-gray-700 shadow-sm rounded-bl-md'
          }`}>
            <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.text}</p>
          </div>
        </div>
      ))}
      {loading && (
        <div className="flex justify-start animate-fade-in">
          <div className="card rounded-bl-md px-4 py-3">
            <div className="flex gap-1">
              <div className="w-2 h-2 rounded-full bg-primary/40 animate-bounce" />
              <div className="w-2 h-2 rounded-full bg-primary/40 animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 rounded-full bg-primary/40 animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        </div>
      )}
      <div ref={scrollRef} />

      {/* Input area */}
      <div className="sticky bottom-0 bg-[rgb(var(--rgb-bg))] pt-2 pb-1">
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
            rows={1}
            className="flex-1 bg-white rounded-xl px-4 py-2.5 text-sm outline-none shadow-sm focus:ring-2 focus:ring-primary/20 resize-none max-h-24"
            placeholder="輸入您的問題..."
          />
          <button
            onClick={send}
            disabled={!input.trim() || loading}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-gradient-to-r from-primary to-secondary text-white flex-shrink-0 active:scale-95 transition-transform disabled:opacity-50"
          >
            <Sparkles size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}