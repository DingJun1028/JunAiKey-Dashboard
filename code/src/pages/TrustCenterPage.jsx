import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ShieldCheck, Fingerprint, Eye, EyeOff, Lock, Unlock,
  Sparkles, Building2, Globe2, ScrollText, Loader2, ChevronRight,
  GitBranch, Landmark, KeyRound, CheckCircle2, XCircle, Plus,
} from 'lucide-react';
import {
  FIVE_T, PRIVACY_LEVELS, VIEWER_ROLES, COMPLIANCE_MATRIX, APPLICATION_SCENARIOS,
  maskValue, maskForViewer, listTrustRecords,
} from '../trustLib';
import {
  createZkProof, listZkProofs, verifyZkProof, markVerification, isSecureContext,
} from '../zkProof';
import { getSupabase } from '../backend/supabaseClient';
import TrustBadge from '../components/TrustBadge';
import useModalDismiss from '../hooks/useModalDismiss';

const TABS = [
  { key: 'overview', label: '5T 總覽', icon: ShieldCheck },
  { key: 'privacy', label: '隱私分級', icon: Eye },
  { key: 'scenarios', label: '應用場景', icon: Sparkles },
  { key: 'compliance', label: '合規對應', icon: Landmark },
  { key: 'ledger', label: '稽核帳本', icon: ScrollText },
  { key: 'zk', label: '零知識證明', icon: KeyRound },
];

const T_COLORS = ['from-emerald-500 to-green-600', 'from-blue-500 to-cyan-500', 'from-violet-500 to-purple-600', 'from-red-500 to-rose-600', 'from-amber-500 to-orange-500'];

export default function TrustCenterPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [auditEntries, setAuditEntries] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);

  // Privacy demo state
  const [demoValue, setDemoValue] = useState('薪資中位數 58000 元');
  const [demoLevel, setDemoLevel] = useState('fuzzy');
  const [demoRole, setDemoRole] = useState('auditor');

  // ZK 零知識證明 state
  const [zkProofs, setZkProofs] = useState([]);
  const [zkLoading, setZkLoading] = useState(true);
  const [zkForm, setZkForm] = useState({ label: '', category: '', secretValue: '' });
  const [zkBusy, setZkBusy] = useState(false);
  const [verifyTarget, setVerifyTarget] = useState(null); // 欲驗證的承諾紀錄
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyResult, setVerifyResult] = useState(null); // { ok, rec } | { ok:false, error }
  const [verifyBusy, setVerifyBusy] = useState(false);
  const secure = isSecureContext();

  useModalDismiss(!!verifyTarget, () => {
    if (!verifyBusy) { setVerifyTarget(null); setVerifyResult(null); }
  });

  useEffect(() => {
    if (tab === 'ledger') loadRecords();
    if (tab === 'zk') loadZk();
  }, [tab]);

  const loadRecords = async () => {
    setLoading(true);
    const data = await listTrustRecords();
    setRecords(data);
    setLoading(false);
  };

  const loadAuditLog = async () => {
    setAuditLoading(true);
    try {
      const { data, error } = await getSupabase()
        .from('evidence_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      setAuditEntries(data ?? []);
    } catch (e) {
      console.error(e);
      setAuditEntries([]);
    } finally {
      setAuditLoading(false);
    }
  };

  const lockedCount = records.filter(r => r.locked !== false).length;
  const unlockedCount = records.length - lockedCount;

  const maskedDemo = useMemo(() => maskValue(demoValue, demoLevel), [demoValue, demoLevel]);
  const roleMaskedDemo = useMemo(() => maskForViewer(demoValue, demoLevel, demoRole), [demoValue, demoLevel, demoRole]);

  const loadZk = async () => {
    setZkLoading(true);
    const data = await listZkProofs();
    setZkProofs(data);
    setZkLoading(false);
  };

  const handleCreateZk = async () => {
    if (!zkForm.label.trim() || !zkForm.secretValue.trim()) return;
    setZkBusy(true);
    await createZkProof({
      label: zkForm.label.trim(),
      category: zkForm.category.trim() || '未分類',
      secretValue: zkForm.secretValue,
      sourceOrigin: '手動建立之零知識承諾',
    });
    setZkForm({ label: '', category: '', secretValue: '' });
    setZkBusy(false);
    await loadZk();
  };

  const openVerify = (rec) => {
    setVerifyTarget(rec);
    setVerifyInput('');
    setVerifyResult(null);
  };

  const handleVerify = async () => {
    if (!verifyTarget || verifyBusy) return;
    setVerifyBusy(true);
    const res = await verifyZkProof(verifyTarget.id, verifyInput);
    if (res.rec) {
      await markVerification(verifyTarget.id, res.ok);
      setVerifyResult(res);
    } else {
      setVerifyResult(res);
    }
    setVerifyBusy(false);
    await loadZk();
  };

  return (
    <div className="h-full flex flex-col bg-[rgb(var(--rgb-bg))]">
      {/* Header */}
      <div className="pt-[env(safe-area-inset-top)] bg-gradient-to-br from-[#0f2e24] via-primary to-secondary relative overflow-hidden flex-shrink-0">
        <div className="absolute inset-0 opacity-[0.07]">
          <svg width="100%" height="100%" viewBox="0 0 400 200">
            <circle cx="350" cy="20" r="60" fill="white" />
            <circle cx="30" cy="30" r="35" fill="white" />
          </svg>
        </div>
        <div className="relative px-5 md:px-8 pt-4 pb-4">
          <div className="flex items-center gap-3 mb-3">
            <button onClick={() => navigate(-1)} className="w-10 h-10 flex items-center justify-center rounded-full bg-white/15 active:bg-white/25">
              <ArrowLeft size={20} className="text-white" />
            </button>
            <div className="flex items-center gap-2 flex-1">
              <ShieldCheck size={20} className="text-emerald-200" />
              <div>
                <h1 className="text-white font-display font-bold text-lg leading-none">信任與隱私中心</h1>
                <p className="text-emerald-200/70 text-[10px] mt-0.5">5T 數據信託協議 · ZK 分級隱私保護</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-100 shadow-sm flex-shrink-0">
        <div className="flex flex-wrap px-3 py-2 gap-2">
          {TABS.map(t => {
            const Icon = t.icon;
            const isActive = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isActive ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-md' : 'bg-gray-50 text-gray-500'
                }`}
              >
                <Icon size={13} />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide px-5 md:px-8 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] lg:pb-8">
        {/* ── Overview ── */}
        {tab === 'overview' && (
          <div className="space-y-3 animate-fade-in">
            <div className="card p-4">
              <p className="text-xs text-gray-500 leading-relaxed">
                「真善美信通」5T 協議是資料治理的核心設計：每筆經確認的單據或數據，都會封裝為一則不可竄改的信任紀錄，
                並標註來源、時間戳與雜湊指紋，讓報告書中的每個數字都能被追溯與驗證。
              </p>
            </div>
            {FIVE_T.map((t, i) => (
              <div key={i} className="card p-4 flex items-start gap-3 animate-fade-in-up" style={{ animationDelay: `${i * 60}ms` }}>
                <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${T_COLORS[i]} flex items-center justify-center flex-shrink-0 text-white font-display font-bold text-lg`}>
                  {t.zh}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-gray-800 text-sm">{t.en}</p>
                    <span className="badge text-[10px] bg-gray-100 text-gray-500 font-medium">{t.label}</span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">{t.means}</p>
                </div>
              </div>
            ))}

            <div className="bg-gradient-to-br from-primary/5 to-secondary/5 rounded-2xl p-4 border border-primary/10">
              <p className="text-xs font-bold text-gray-700 mb-2 flex items-center gap-1.5">
                <GitBranch size={13} className="text-primary" /> 技術實現流程
              </p>
              <div className="space-y-1.5">
                {['資料封裝：於資料精靈勾選單據時，自動標準化封裝', '唯一識別：產生不可逆雜湊值並加蓋時間戳', '存證儲存：寫入信任帳本，確保紀錄不被覆寫', '確信背書：提供完整生命週期紀錄供稽核追溯'].map((s, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-primary/15 text-primary text-[9px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                    <p className="text-[11px] text-gray-600 leading-relaxed">{s}</p>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => navigate('/wizard')}
              className="card w-full p-4 flex items-center gap-3 active:scale-[0.98] transition-transform"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Lock size={18} className="text-emerald-600" />
              </div>
              <div className="flex-1 text-left">
                <p className="font-semibold text-gray-800 text-sm">前往資料精靈勾選單據</p>
                <p className="text-[10px] text-gray-400">每次勾選收集完成，即自動生成信任紀錄</p>
              </div>
              <ChevronRight size={16} className="text-gray-300" />
            </button>
          </div>
        )}

        {/* ── Privacy ── */}
        {tab === 'privacy' && (
          <div className="space-y-3 animate-fade-in">
            {PRIVACY_LEVELS.map((lv, i) => (
              <div key={lv.key} className={`card p-4 border ${lv.border} animate-fade-in-up`} style={{ animationDelay: `${i * 50}ms` }}>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`badge text-[10px] font-bold ${lv.bg} ${lv.color}`}>{lv.label}</span>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">{lv.desc}</p>
              </div>
            ))}

            {/* Interactive demo */}
            <div className="card p-4">
              <p className="text-xs font-bold text-gray-700 mb-3 flex items-center gap-1.5"><Eye size={13} className="text-primary" /> 隱私遮罩試算</p>
              <label className="text-[10px] text-gray-400 mb-1 block">原始內容</label>
              <input
                value={demoValue}
                onChange={(e) => setDemoValue(e.target.value)}
                className="w-full bg-gray-50 rounded-lg px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-primary/20 mb-3"
                placeholder="輸入敏感資料，例如：薪資、供應商代碼..."
              />
              <div className="flex gap-1.5 mb-3 flex-wrap">
                {PRIVACY_LEVELS.map(lv => (
                  <button
                    key={lv.key}
                    onClick={() => setDemoLevel(lv.key)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-semibold transition-all ${
                      demoLevel === lv.key ? `${lv.bg} ${lv.color} ring-1 ring-inset ring-current` : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {lv.short}
                  </button>
                ))}
              </div>
              <div className="bg-gray-900 rounded-xl p-3.5 flex items-center gap-2">
                <EyeOff size={14} className="text-emerald-300 flex-shrink-0" />
                <p className="text-emerald-300 text-xs font-mono break-all">{maskedDemo}</p>
              </div>
            </div>

            {/* Viewer role demo */}
            <div className="card p-4">
              <p className="text-xs font-bold text-gray-700 mb-3 flex items-center gap-1.5"><Building2 size={13} className="text-secondary" /> 依身分動態呈現</p>
              <div className="space-y-2 mb-3">
                {VIEWER_ROLES.map(r => (
                  <button
                    key={r.key}
                    onClick={() => setDemoRole(r.key)}
                    className={`w-full text-left rounded-xl p-2.5 border transition-all ${
                      demoRole === r.key ? 'bg-primary/5 border-primary/30' : 'bg-gray-50 border-transparent'
                    }`}
                  >
                    <p className={`text-xs font-semibold ${demoRole === r.key ? 'text-primary' : 'text-gray-700'}`}>{r.label}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">{r.desc}</p>
                  </button>
                ))}
              </div>
              <div className="bg-gray-50 rounded-xl p-3.5">
                <p className="text-[10px] text-gray-400 mb-1">此身分看到的內容：</p>
                <p className="text-xs font-mono text-gray-700 break-all">{roleMaskedDemo}</p>
              </div>
            </div>
          </div>
        )}

        {/* ── Scenarios ── */}
        {tab === 'scenarios' && (
          <div className="space-y-2.5 animate-fade-in">
            {APPLICATION_SCENARIOS.map((s, i) => (
              <div key={i} className="card p-4 animate-fade-in-up" style={{ animationDelay: `${i * 50}ms` }}>
                <p className="font-bold text-gray-800 text-sm mb-2">{s.title}</p>
                <div className="flex items-start gap-2 mb-1.5">
                  <span className="badge text-[10px] bg-red-50 text-red-500 font-semibold flex-shrink-0 mt-0.5">痛點</span>
                  <p className="text-[11px] text-gray-500 leading-relaxed">{s.pain}</p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="badge text-[10px] bg-emerald-50 text-emerald-600 font-semibold flex-shrink-0 mt-0.5">解法</span>
                  <p className="text-[11px] text-gray-600 leading-relaxed">{s.solution}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Compliance ── */}
        {tab === 'compliance' && (
          <div className="space-y-2.5 animate-fade-in">
            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-3.5">
              <p className="text-[11px] text-amber-700 leading-relaxed">
                以下為技術特性設計參考對應，說明本平台的資料治理機制如何呼應各項法規精神，並非正式取得之官方認證或法律意見。
              </p>
            </div>
            {COMPLIANCE_MATRIX.map((c, i) => (
              <div key={i} className="card p-4 animate-fade-in-up" style={{ animationDelay: `${i * 50}ms` }}>
                <div className="flex items-center gap-2 mb-2">
                  <Globe2 size={14} className="text-secondary flex-shrink-0" />
                  <p className="font-bold text-gray-800 text-sm">{c.law}</p>
                </div>
                <p className="text-[11px] text-gray-400 mb-1.5">核心要求：{c.requirement}</p>
                <div className="bg-gray-50 rounded-lg px-3 py-2">
                  <p className="text-[11px] text-gray-600 leading-relaxed">{c.mapping}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Ledger ── */}
        {tab === 'ledger' && (
          <div className="space-y-3 animate-fade-in">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="card p-3.5 text-center">
                <p className="text-xl font-bold text-emerald-500">{lockedCount}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">已封存紀錄</p>
              </div>
              <div className="card p-3.5 text-center">
                <p className="text-xl font-bold text-gray-400">{unlockedCount}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">曾解鎖紀錄</p>
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center py-10"><Loader2 size={24} className="text-primary animate-spin" /></div>
            ) : records.length === 0 ? (
              <div className="card p-8 text-center">
                <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-primary/10 flex items-center justify-center">
                  <Fingerprint className="text-primary" size={24} />
                </div>
                <p className="text-gray-600 font-medium text-sm">尚無信任紀錄</p>
                <p className="text-gray-400 text-xs mt-1">於資料精靈勾選單據後會自動產生</p>
              </div>
            ) : (
              records.map((r, i) => (
                <div key={r.id || i} className="card p-3.5 flex items-center gap-3 animate-fade-in-up" style={{ animationDelay: `${i * 30}ms` }}>
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${r.locked !== false ? 'bg-emerald-50' : 'bg-gray-100'}`}>
                    {r.locked !== false ? <Lock size={14} className="text-emerald-600" /> : <Unlock size={14} className="text-gray-400" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-800 truncate">{r.label}</p>
                    <p className="text-[10px] text-gray-400 truncate">{r.category} · {r.hash?.slice(0, 12)}...</p>
                  </div>
                  <TrustBadge record={r} />
                </div>
              ))
            )}

            {/* 稽核日誌（append-only evidence_log） */}
            <div className="mt-4 card p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                  <ScrollText size={13} className="text-primary" /> 稽核日誌
                </p>
                <button
                  onClick={loadAuditLog}
                  disabled={auditLoading}
                  className="text-[10px] font-semibold text-primary px-2.5 py-1 rounded-lg bg-primary/10 active:bg-primary/20 disabled:opacity-50"
                >
                  {auditLoading ? '載入中…' : '載入'}
                </button>
              </div>
              {auditEntries.length === 0 ? (
                <p className="text-[10px] text-gray-400">尚未載入或無紀錄。</p>
              ) : (
                <div className="space-y-1.5 max-h-60 overflow-y-auto scrollbar-hide">
                  {auditEntries.map((e, i) => (
                    <div key={e.id || i} className="bg-gray-50 rounded-xl p-2.5">
                      <p className="text-[10px] font-mono text-gray-600 truncate">{e.record_table} · {e.record_id}</p>
                      <p className="text-[10px] text-gray-400">{e.created_at}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── ZK 零知識證明 ── */}
        {tab === 'zk' && (
          <div className="space-y-3 animate-fade-in">
            <div className="bg-gradient-to-br from-primary/10 to-secondary/10 border border-primary/15 rounded-2xl p-4">
              <p className="text-xs font-bold text-gray-800 mb-1.5 flex items-center gap-1.5">
                <KeyRound size={13} className="text-primary" /> 密碼學承諾 · 選擇性揭露
              </p>
              <p className="text-[11px] text-gray-600 leading-relaxed">
                針對敏感數值（如碳排放量、薪資、製程參數），以 SHA-256 承諾方案建立不可竄改的承諾值，
                只把「承諾值＋鹽」寫入帳本、<span className="font-semibold text-primary">從不儲存明文</span>。
                持有者日後可選擇性揭露以完成驗證，證明「此數值自承諾以來未被更動」，
                而不必在揭露前把原始數據交給任何一方。
              </p>
              <div className="mt-2 bg-white/70 rounded-lg px-3 py-2">
                <p className="text-[10px] text-gray-400 leading-relaxed">
                  誠實說明：此為密碼學承諾（hiding／binding 兩項性質）與選擇性揭露驗證，是零知識證明的基礎原語，
                  並非 zk-SNARK 電路證明或第三方官方認證。
                </p>
              </div>
            </div>

            {!secure && (
              <div className="bg-amber-50 border border-amber-100 rounded-2xl p-3.5">
                <p className="text-[11px] text-amber-700 leading-relaxed">
                  目前環境不具備安全雜湊能力（需 https）。請於發佈後的正式網址使用零知識證明功能。
                </p>
              </div>
            )}

            {/* 建立承諾 */}
            <div className="card p-4">
              <p className="text-xs font-bold text-gray-700 mb-3 flex items-center gap-1.5">
                <Plus size={13} className="text-primary" /> 建立零知識承諾
              </p>
              <label className="text-[10px] text-gray-400 mb-1 block">資料名稱</label>
              <input
                value={zkForm.label}
                onChange={(e) => setZkForm({ ...zkForm, label: e.target.value })}
                className="w-full bg-gray-50 rounded-lg px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-primary/20 mb-2"
                placeholder="例如：範疇一溫室氣體排放量"
              />
              <label className="text-[10px] text-gray-400 mb-1 block">類別（選填）</label>
              <input
                value={zkForm.category}
                onChange={(e) => setZkForm({ ...zkForm, category: e.target.value })}
                className="w-full bg-gray-50 rounded-lg px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-primary/20 mb-2"
                placeholder="例如：環境 / 社會 / 治理"
              />
              <label className="text-[10px] text-gray-400 mb-1 block">敏感數值（明文，僅用於計算承諾，不會儲存）</label>
              <input
                value={zkForm.secretValue}
                onChange={(e) => setZkForm({ ...zkForm, secretValue: e.target.value })}
                className="w-full bg-gray-50 rounded-lg px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-primary/20 mb-3 font-mono"
                placeholder="例如：12840 公噸 CO2e"
              />
              <button
                onClick={handleCreateZk}
                disabled={zkBusy || !secure || !zkForm.label.trim() || !zkForm.secretValue.trim()}
                className="btn-primary w-full py-2.5 rounded-xl text-xs font-bold gap-1.5 disabled:opacity-40 active:scale-[0.98] transition-transform"
              >
                {zkBusy ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={14} />}
                建立承諾（明文不落庫）
              </button>
            </div>

            {/* 承諾清單 */}
            {zkLoading ? (
              <div className="flex justify-center py-10"><Loader2 size={24} className="text-primary animate-spin" /></div>
            ) : zkProofs.length === 0 ? (
              <div className="card p-8 text-center">
                <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-primary/10 flex items-center justify-center">
                  <KeyRound className="text-primary" size={24} />
                </div>
                <p className="text-gray-600 font-medium text-sm">尚無零知識承諾</p>
                <p className="text-gray-400 text-xs mt-1">建立後僅存承諾值，明文不落庫</p>
              </div>
            ) : (
              zkProofs.map((p, i) => (
                <div key={p.id || i} className="card p-3.5 flex items-center gap-3 animate-fade-in-up" style={{ animationDelay: `${i * 30}ms` }}>
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${p.status === 'verified' ? 'bg-emerald-50' : 'bg-violet-50'}`}>
                    {p.status === 'verified' ? <CheckCircle2 size={14} className="text-emerald-600" /> : <KeyRound size={14} className="text-violet-500" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-800 truncate">{p.label}</p>
                    <p className="text-[10px] text-gray-400 truncate font-mono">{p.commitment?.slice(0, 16)}…</p>
                    <p className="text-[10px] text-gray-400 truncate">{p.category}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span className={`badge text-[9px] font-bold ${p.status === 'verified' ? 'bg-emerald-50 text-emerald-600' : 'bg-violet-50 text-violet-600'}`}>
                      {p.status === 'verified' ? '已驗證' : '已承諾'}
                    </span>
                    <button
                      onClick={() => openVerify(p)}
                      className="text-[10px] font-semibold text-primary px-2 py-1 rounded-lg bg-primary/10 active:bg-primary/20"
                    >
                      驗證
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* ZK 驗證底部面板 */}
      {verifyTarget && (
        <div
          className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center"
          style={{ height: 'var(--visual-height, 100dvh)' }}
          onClick={() => { if (!verifyBusy) { setVerifyTarget(null); setVerifyResult(null); } }}
          role="dialog"
          aria-modal="true"
          aria-label="選擇性揭露驗證"
        >
          <div
            className="w-full max-w-md mx-3 bg-white rounded-3xl p-5 overflow-y-auto animate-scale-in"
            style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-gray-200 mx-auto mb-4" />
            <p className="text-sm font-bold text-gray-800 mb-1 flex items-center gap-2">
              <KeyRound size={16} className="text-primary" /> 選擇性揭露驗證
            </p>
            <p className="text-[11px] text-gray-500 mb-4">
              輸入原始數值以重算承諾值。明文僅於本次比對使用，<span className="font-semibold text-primary">仍不寫入帳本</span>。
            </p>
            <div className="bg-gray-50 rounded-xl p-3 mb-3">
              <p className="text-[10px] text-gray-400 mb-1">驗證對象</p>
              <p className="text-xs font-semibold text-gray-800">{verifyTarget.label}</p>
              <p className="text-[10px] text-gray-400 font-mono mt-1">{verifyTarget.commitment?.slice(0, 20)}…</p>
            </div>
            <input
              value={verifyInput}
              onChange={(e) => { setVerifyInput(e.target.value); setVerifyResult(null); }}
              className="w-full bg-gray-50 rounded-lg px-3 py-2.5 text-xs outline-none focus:ring-2 focus:ring-primary/20 mb-3 font-mono"
              placeholder="輸入原始數值"
              autoFocus
            />
            {verifyResult && (
              <div className={`rounded-xl p-3.5 mb-3 flex items-start gap-2 ${verifyResult.ok ? 'bg-emerald-50' : 'bg-red-50'}`}>
                {verifyResult.ok ? (
                  <CheckCircle2 size={16} className="text-emerald-600 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <p className={`text-xs font-bold ${verifyResult.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                    {verifyResult.ok ? '證明通過 ✓ 承諾相符' : '驗證失敗'}
                  </p>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    {verifyResult.ok
                      ? '此數值與承諾一致，自承諾以來未遭竄改。'
                      : '輸入值與承諾不符（或找不到紀錄）。'}
                  </p>
                </div>
              </div>
            )}
            <button
              onClick={handleVerify}
              disabled={verifyBusy || !verifyInput.trim()}
              className="btn-primary w-full py-2.5 rounded-xl text-xs font-bold gap-1.5 disabled:opacity-40 active:scale-[0.98] transition-transform"
            >
              {verifyBusy ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
              驗證承諾
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
