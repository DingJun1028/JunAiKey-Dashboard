import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../backend/index.js';
import { extractPlaceholders, loadContext } from '../context';
import ProgressRing from '../components/ProgressRing';
import GlobalContextPanel from '../components/GlobalContextPanel';
import BenchmarkModal from '../components/BenchmarkModal';
import { createReportFromTemplate, TEMPLATE_STATS } from '../reportTemplate';
import { Plus, Leaf, TrendingUp, AlertTriangle, ArrowRight, Globe2, Wand2, ShieldCheck, Zap, Rocket, ClipboardList, Download } from 'lucide-react';

export default function HomePage() {
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ completion: 0, sections: 0, filled: 0, todos: 0, completed: 0 });
  const [showContext, setShowContext] = useState(false);
  const [showBenchmark, setShowBenchmark] = useState(false);
  const [ctx, setCtx] = useState(null);

  useEffect(() => {
    loadData();
    loadCtx();
  }, []);

  const loadCtx = async () => {
    const c = await loadContext();
    setCtx(c);
  };

  const loadData = async () => {
    try {
      const data = await db.select('reports', {}, { limit: 50, order: '-updatedAt' });
      setReports(data);
      let totalSections = 0, filledSections = 0, totalTodos = 0, completedCount = 0;
      data.forEach(r => {
        if (r.status === 'completed') completedCount++;
        (r.chapters || []).forEach(ch => {
          (ch.sections || []).forEach(s => {
            totalSections++;
            if (s.content && s.content.trim().length > 20) filledSections++;
          });
        });
        totalTodos += extractPlaceholders(r.chapters || []).length;
      });
      setStats({
        completion: totalSections > 0 ? Math.round((filledSections / totalSections) * 100) : 0,
        sections: totalSections,
        filled: filledSections,
        todos: totalTodos,
        completed: completedCount,
      });
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const createReport = async () => {
    // 一鍵套用：GRI + SASB + TCFD + SDGs 完整框架章節骨架（單一事實來源見 reportTemplate.js）
    const report = await db.insert('reports', createReportFromTemplate());
    navigate(`/report/${report.id}`);
  };

  const recentReports = reports.slice(0, 5);

  return (
    <div className="h-full overflow-y-auto scrollbar-hide pb-[calc(3.5rem+env(safe-area-inset-bottom,0px)+1rem)]">
      {/* Hero */}
      <div className="relative pt-[env(safe-area-inset-top)] bg-gradient-to-br from-primary via-[#064b78] to-secondary overflow-hidden">
        <div className="absolute inset-0 opacity-[0.06]">
          <svg width="100%" height="100%" viewBox="0 0 400 300">
            <path d="M0,150 Q100,50 200,150 T400,150" fill="none" stroke="white" strokeWidth="1"/>
            <path d="M0,200 Q100,100 200,200 T400,200" fill="none" stroke="white" strokeWidth="0.5"/>
            <circle cx="320" cy="60" r="40" fill="white" opacity="0.3"/>
            <circle cx="80" cy="40" r="25" fill="white" opacity="0.2"/>
          </svg>
        </div>

        <div className="relative px-5 md:px-8 pt-5 md:pt-7 pb-7 md:pb-9">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center">
              <Leaf className="text-emerald-200" size={22} />
            </div>
            <div>
              <h1 className="font-display text-white text-xl font-bold tracking-tight">ESG GO</h1>
              <p className="text-emerald-200/80 text-[10px] font-medium">
                {ctx?.companyName ? `${ctx.companyName} · ` : ''}AI 永續報告撰寫平台
              </p>
            </div>
          </div>

          {/* Stats Row */}
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0">
              <ProgressRing
                percent={stats.completion}
                size={68}
                stroke={5}
                color="#6ee7b7"
                bgColor="rgba(255,255,255,0.12)"
              />
            </div>
            <div className="flex-1 grid grid-cols-3 gap-2 md:gap-3">
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-2.5 md:p-3">
                <p className="text-white text-lg md:text-xl font-bold">{reports.length}</p>
                <p className="text-emerald-200/70 text-[9px] md:text-[10px] font-medium">報告數</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-2.5 md:p-3">
                <p className="text-white text-lg md:text-xl font-bold">{stats.filled}<span className="text-emerald-200/50 text-xs">/{stats.sections}</span></p>
                <p className="text-emerald-200/70 text-[9px] md:text-[10px] font-medium">已填段落</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-2.5 md:p-3">
                <div className="flex items-center gap-1">
                  <p className="text-white text-lg md:text-xl font-bold">{stats.todos}</p>
                  {stats.todos > 0 && <AlertTriangle size={12} className="text-amber-300" />}
                </div>
                <p className="text-emerald-200/70 text-[9px] md:text-[10px] font-medium">待補項</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="px-5 md:px-8 -mt-4 relative z-10">
        <button
          onClick={createReport}
          className="card w-full shadow-lg shadow-primary/8 p-4 flex items-center gap-4 active:scale-[0.98] transition-transform"
        >
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-md shadow-primary/20">
            <Plus className="text-white" size={24} />
          </div>
          <div className="text-left flex-1">
            <p className="font-bold text-gray-800">建立新報告</p>
            <p className="text-[11px] text-gray-400 mt-0.5">一鍵套用 GRI 完整框架 · {TEMPLATE_STATS.chapters} 章 {TEMPLATE_STATS.sections} 段落</p>
          </div>
          <ArrowRight size={18} className="text-gray-300" />
        </button>
      </div>

      {/* First-time journey guide — shown only before the first report exists */}
      {!loading && reports.length === 0 && (
        <div className="px-5 md:px-8 mt-4">
          <div className="card border border-emerald-100 p-4 animate-fade-in-up">
            <p className="text-xs font-bold text-gray-800 mb-3">三步完成你的第一份永續報告</p>
            <div className="space-y-2.5">
              {[
                { n: '1', t: '建立報告', d: '一鍵套用 GRI 完整框架', icon: Plus, c: 'from-primary to-secondary' },
                { n: '2', t: '收集數據', d: '上傳單據，讓內容有憑據', icon: ClipboardList, c: 'from-amber-500 to-orange-500' },
                { n: '3', t: '生成與匯出', d: 'AI 生成全文，匯出 PDF/Word', icon: Download, c: 'from-blue-500 to-indigo-500' },
              ].map((s) => (
                <div key={s.n} className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${s.c} flex items-center justify-center flex-shrink-0`}>
                    <s.icon size={15} className="text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-gray-700"><span className="text-primary">{s.n}.</span> {s.t}</p>
                    <p className="text-[10px] text-gray-400">{s.d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Data Readiness Entry */}
      <div className="px-5 md:px-8 mt-4">
        <button
          onClick={() => navigate('/readiness')}
          className="w-full bg-gradient-to-r from-white to-emerald-50/60 card p-4 border border-emerald-100 flex items-center gap-3 active:scale-[0.98] transition-transform"
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400 to-green-500 flex items-center justify-center shadow-md shadow-emerald-500/20">
            <Zap className="text-white" size={22} />
          </div>
          <div className="text-left flex-1">
            <p className="font-bold text-gray-800 text-sm">資料就緒度儀表板</p>
            <p className="text-[11px] text-gray-400 mt-0.5">一眼看出哪些章節可立即生成、哪些還缺資料</p>
          </div>
          <ArrowRight size={18} className="text-gray-300" />
        </button>
      </div>

      {/* Growth Center Entry */}
      <div className="px-5 md:px-8 mt-4">
        <button
          onClick={() => navigate('/growth')}
          className="w-full bg-gradient-to-r from-[#0f3d2e] via-primary to-secondary rounded-2xl shadow-md shadow-primary/20 p-4 flex items-center gap-3 active:scale-[0.98] transition-transform"
        >
          <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center animate-pulse-glow">
            <Rocket className="text-emerald-200" size={22} />
          </div>
          <div className="text-left flex-1">
            <p className="font-bold text-white text-sm">永續成長中心</p>
            <p className="text-emerald-200/80 text-[11px] mt-0.5">永久察覺現況 · 即時指出最佳下一著</p>
          </div>
          <ArrowRight size={18} className="text-emerald-200/70" />
        </button>
      </div>

      {/* Quick Tools */}
      <div className="px-5 md:px-8 mt-5">
        <h2 className="font-display text-base md:text-lg font-bold text-gray-800 mb-3">快速工具</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { icon: Wand2, label: '資料精靈', desc: '單據清單', color: 'from-primary to-secondary', action: () => navigate('/wizard') },
            { icon: TrendingUp, label: '標竿分析', desc: '同業比較', color: 'from-violet-500 to-purple-600', action: () => setShowBenchmark(true) },
            { icon: Globe2, label: '上下文', desc: '跨章記憶', color: 'from-blue-500 to-cyan-500', action: () => setShowContext(true) },
            { icon: ShieldCheck, label: '信任中心', desc: '5T 隱私保護', color: 'from-emerald-500 to-green-600', action: () => navigate('/trust') },
          ].map((tool, i) => (
            <button
              key={i}
              onClick={tool.action}
              className="card p-3.5 text-left active:scale-[0.96] transition-transform animate-fade-in-up"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${tool.color} flex items-center justify-center mb-2`}>
                <tool.icon className="text-white" size={18} />
              </div>
              <p className="text-xs font-bold text-gray-800">{tool.label}</p>
              <p className="text-[10px] text-gray-400">{tool.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Reports */}
      <div className="px-5 md:px-8 mt-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-base md:text-lg font-bold text-gray-800">最近報告</h2>
          {reports.length > 0 && (
            <button onClick={() => navigate('/reports')} className="text-xs text-secondary font-semibold flex items-center gap-0.5 min-h-[44px] px-2 -mr-2" aria-label="查看全部報告">
              全部 <ArrowRight size={12} />
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => (
              <div key={i} className="skeleton h-20 w-full" />
            ))}
          </div>
        ) : reports.length === 0 ? (
          <div className="card p-8 text-center animate-fade-in-up">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
              <Leaf className="text-primary" size={28} />
            </div>
            <p className="text-gray-600 font-bold">尚未建立報告</p>
            <p className="text-gray-400 text-xs mt-1">點擊上方按鈕開始撰寫 ESG 永續報告</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentReports.map((report, i) => {
              const chCount = report.chapters?.length || 0;
              const secCount = (report.chapters || []).reduce((a, ch) => a + (ch.sections?.length || 0), 0);
              const filledCount = (report.chapters || []).reduce((a, ch) => a + (ch.sections || []).filter(s => s.content && s.content.trim().length > 20).length, 0);
              const pct = secCount > 0 ? Math.round((filledCount / secCount) * 100) : 0;
              const todos = extractPlaceholders(report.chapters || []).length;

              return (
                <button
                  key={report.id}
                  onClick={() => navigate(`/report/${report.id}`)}
                  className="card w-full p-4 text-left active:scale-[0.98] transition-transform animate-fade-in-up"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <div className="flex items-center gap-3">
                    <ProgressRing percent={pct} size={44} stroke={3.5} color="rgb(var(--rgb-secondary))" bgColor="rgba(var(--rgb-secondary), 0.1)" />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-gray-800 text-sm truncate">{report.title}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-gray-400">{chCount} 章 · {secCount} 段</span>
                        {todos > 0 && (
                          <span className="badge text-[10px] bg-amber-50 text-amber-600 font-medium flex items-center gap-0.5">
                            <AlertTriangle size={8} /> {todos} 待補
                          </span>
                        )}
                      </div>
                    </div>
                    <span className={`text-[10px] px-2.5 py-1 rounded-full font-semibold ${
                      report.status === 'completed'
                        ? 'bg-primary/10 text-primary'
                        : 'bg-amber-50 text-amber-600'
                    }`}>
                      {report.status === 'completed' ? '已完成' : '草稿'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="h-6 md:h-8" />

      {/* Modals accessible from homepage */}
      <GlobalContextPanel
        visible={showContext}
        onClose={() => { setShowContext(false); loadCtx(); }}
        chapters={reports.flatMap(r => r.chapters || [])}
        onNavigateToSection={(chIdx, secId) => {
          // Find the right report
          let cumChIdx = 0;
          for (const r of reports) {
            const chLen = r.chapters?.length || 0;
            if (chIdx < cumChIdx + chLen) {
              navigate(`/report/${r.id}`);
              return;
            }
            cumChIdx += chLen;
          }
        }}
      />
      <BenchmarkModal
        visible={showBenchmark}
        onClose={() => setShowBenchmark(false)}
        onInsert={() => setShowBenchmark(false)}
        chapterTitle=""
      />
    </div>
  );
}
