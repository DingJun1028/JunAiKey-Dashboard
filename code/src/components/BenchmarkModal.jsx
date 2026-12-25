import React, { useState, useEffect } from 'react';
import { ai } from '../backend/index.js';
import { loadContext, saveContext } from '../context';
import useModalDismiss from '../hooks/useModalDismiss';
import {
  X, Loader2, Building2, TrendingUp, Target, ArrowRight,
  ChevronDown, Plus, Trash2, FileText, ListChecks, Clock, RotateCcw
} from 'lucide-react';

const INDUSTRIES = [
  '半導體與電子', '金融與銀行', '石化與能源', '食品與飲料', '零售與消費',
  '電信與科技', '營建與不動產', '紡織與製造', '醫療與生技', '運輸與物流',
  '鋼鐵與金屬', '航運與海運', '汽車與零組件', '化學與材料',
];

const EXAMPLE_BENCHMARKS = {
  '半導體與電子': ['台積電', '聯發科', '日月光'],
  '金融與銀行': ['國泰金控', '富邦金控', '中信金控'],
  '石化與能源': ['台塑', '中油', '台達電'],
  '食品與飲料': ['統一企業', '味全', '大成'],
  '零售與消費': ['全聯', '統一超商', '家樂福'],
  '電信與科技': ['中華電信', '遠傳', '台灣大'],
  '營建與不動產': ['國建', '興富發', '遠雄'],
  '紡織與製造': ['遠東新世紀', '儒鴻', '聚陽'],
  '醫療與生技': ['國泰醫院', '長庚', '中國醫藥大學'],
  '運輸與物流': ['長榮海運', '陽明海運', '中華航空'],
  '鋼鐵與金屬': ['中鋼', '豐興', '東和鋼鐵'],
  '航運與海運': ['長榮海運', '萬海航運', '陽明海運'],
  '汽車與零組件': ['裕隆', '和泰汽車', '東陽'],
  '化學與材料': ['台化', '南亞', '永光化學'],
};

export default function BenchmarkModal({ visible, onClose, onInsert, chapterTitle }) {
  const [industry, setIndustry] = useState('');
  const [showIndustryPicker, setShowIndustryPicker] = useState(false);
  const [companies, setCompanies] = useState(['', '', '']);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [step, setStep] = useState('input');
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    if (visible) loadHistory();
  }, [visible]);

  const loadHistory = async () => {
    const ctx = await loadContext();
    setHistory(ctx.benchmarkHistory || []);
    if (ctx.industry && !industry) {
      setIndustry(ctx.industry);
      const examples = EXAMPLE_BENCHMARKS[ctx.industry] || ['', '', ''];
      setCompanies(examples);
    }
  };

  const handleIndustrySelect = (ind) => {
    setIndustry(ind);
    setShowIndustryPicker(false);
    const examples = EXAMPLE_BENCHMARKS[ind] || ['', '', ''];
    setCompanies(examples);
  };

  const updateCompany = (idx, val) => {
    const updated = [...companies];
    updated[idx] = val;
    setCompanies(updated);
  };

  const addCompany = () => {
    if (companies.length < 5) setCompanies([...companies, '']);
  };

  const removeCompany = (idx) => {
    if (companies.length > 1) setCompanies(companies.filter((_, i) => i !== idx));
  };

  const runBenchmark = async () => {
    if (!industry || companies.filter(c => c.trim()).length === 0) return;
    setLoading(true);
    try {
      const validCompanies = companies.filter(c => c.trim());
      const prompt = `你是 ESG 永續報告的產業分析專家。請針對以下資訊產出標竿比較分析：

產業：${industry}
標竿公司：${validCompanies.join('、')}
${chapterTitle ? `目前章節主題：${chapterTitle}` : ''}

請用以下 JSON 格式回覆（不要加任何 markdown 標記）：
{
  "comparisonTable": {
    "headers": ["面向", ${validCompanies.map(c => `"${c}"`).join(', ')}, "產業平均"],
    "rows": [
      ["碳排放目標", ...各公司做法, "..."],
      ["再生能源使用", ...各公司做法, "..."],
      ["社會責任", ...各公司做法, "..."],
      ["治理透明度", ...各公司做法, "..."],
      ["供應鏈管理", ...各公司做法, "..."]
    ]
  },
  "gapAnalysis": [
    {"area": "差距面向1", "benchmark": "標竿做法", "currentGap": "可能差距描述", "priority": "高"},
    {"area": "差距面向2", "benchmark": "標竿做法", "currentGap": "可能差距描述", "priority": "中"},
    {"area": "差距面向3", "benchmark": "標竿做法", "currentGap": "可能差距描述", "priority": "低"}
  ],
  "recommendations": [
    {"title": "推薦策略1", "description": "詳細說明 50-80 字", "timeline": "短期", "impact": "高"},
    {"title": "推薦策略2", "description": "詳細說明 50-80 字", "timeline": "中期", "impact": "高"},
    {"title": "推薦策略3", "description": "詳細說明 50-80 字", "timeline": "中期", "impact": "中"},
    {"title": "推薦策略4", "description": "詳細說明 50-80 字", "timeline": "長期", "impact": "中"},
    {"title": "推薦策略5", "description": "詳細說明 50-80 字", "timeline": "長期", "impact": "低"}
  ],
  "summary": "整體分析摘要 100-150 字"
}

請務必用繁體中文回答，確保內容專業且具體。`;

      const res = await ai.run(prompt, { skipTone: true });
      const text = res.text || '';
      let parsed;
      try {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
      } catch (e) {
        parsed = {
          comparisonTable: { headers: ['面向', ...validCompanies], rows: [['分析結果', ...validCompanies.map(() => text.slice(0, 100))]] },
          gapAnalysis: [{ area: '整體差距', benchmark: '待分析', currentGap: text.slice(0, 200), priority: '中' }],
          recommendations: [{ title: '綜合建議', description: text.slice(0, 200), timeline: '中期', impact: '中' }],
          summary: text.slice(0, 200),
        };
      }
      setResult(parsed);
      setStep('result');

      // Save to history
      const ctx = await loadContext();
      const historyEntry = {
        id: Date.now().toString(),
        industry,
        companies: validCompanies,
        chapterTitle: chapterTitle || '',
        timestamp: new Date().toISOString(),
        result: parsed,
      };
      const updatedHistory = [historyEntry, ...(ctx.benchmarkHistory || []).slice(0, 9)];
      await saveContext({ ...ctx, benchmarkHistory: updatedHistory, industry });
      setHistory(updatedHistory);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const loadHistoryItem = (item) => {
    setResult(item.result);
    setIndustry(item.industry);
    setCompanies(item.companies);
    setStep('result');
    setShowHistory(false);
  };

  const insertAsParagraph = (rec) => {
    const text = `【${rec.title}】\n${rec.description}\n時程：${rec.timeline}｜影響程度：${rec.impact}`;
    onInsert({ type: 'paragraph', content: text });
  };

  const insertAsBullets = (recs) => {
    const bullets = recs.map(r => `${r.title}（${r.timeline}，影響：${r.impact}）：${r.description}`);
    onInsert({ type: 'bullets', content: bullets.join('\n'), bullets });
  };

  const insertTable = () => {
    if (!result?.comparisonTable) return;
    const { headers, rows } = result.comparisonTable;
    let md = headers.join(' | ') + '\n';
    md += headers.map(() => '---').join(' | ') + '\n';
    rows.forEach(row => { md += row.join(' | ') + '\n'; });
    onInsert({ type: 'paragraph', content: md });
  };

  const insertGapAnalysis = () => {
    if (!result?.gapAnalysis) return;
    const items = result.gapAnalysis.map(g =>
      `【${g.area}】（優先級：${g.priority}）\n標竿做法：${g.benchmark}\n目前差距：${g.currentGap}`
    );
    onInsert({ type: 'paragraph', content: items.join('\n\n') });
  };

  const insertSummary = () => {
    if (!result?.summary) return;
    onInsert({ type: 'paragraph', content: `【標竿分析摘要】\n${result.summary}` });
  };

  const handleClose = () => {
    onClose();
    if (step === 'result') {
      setTimeout(() => { setStep('input'); setResult(null); }, 300);
    }
  };

  useModalDismiss(visible, handleClose);

  if (!visible) return null;

  const priorityColor = (p) => {
    if (p === '高') return 'bg-red-100 text-red-600';
    if (p === '中') return 'bg-amber-100 text-amber-600';
    return 'bg-green-100 text-green-600';
  };

  const impactColor = (i) => {
    if (i === '高') return 'text-primary font-bold';
    if (i === '中') return 'text-secondary font-semibold';
    return 'text-gray-500';
  };

  const timelineIcon = (t) => {
    if (t === '短期') return '⚡';
    if (t === '中期') return '📅';
    return '🎯';
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="標竿比較分析"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl mx-3 bg-[rgb(var(--rgb-bg))] rounded-3xl animate-scale-in overflow-hidden flex flex-col"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
      >
        {/* Header */}
        <div className="bg-white px-5 pt-5 pb-3 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <TrendingUp className="text-white" size={18} />
            </div>
            <div>
              <h3 className="font-display font-bold text-gray-800">標竿比較分析</h3>
              <p className="text-[10px] text-gray-400">同產業前三標竿比較</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {history.length > 0 && step === 'input' && (
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 active:bg-gray-200"
              >
                <Clock size={16} className="text-gray-500" />
              </button>
            )}
            <button onClick={handleClose} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 active:bg-gray-200">
              <X size={16} className="text-gray-500" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto scrollbar-hide px-5 py-4">
          {/* History Panel */}
          {showHistory && (
            <div className="mb-4 space-y-2 animate-fade-in">
              <h4 className="text-xs font-semibold text-gray-500 flex items-center gap-1">
                <Clock size={12} /> 分析歷史紀錄
              </h4>
              {history.map((h) => (
                <button
                  key={h.id}
                  onClick={() => loadHistoryItem(h)}
                  className="w-full bg-white rounded-xl p-3 shadow-sm text-left active:scale-[0.98] transition-transform"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-gray-800">{h.industry}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{h.companies.join('、')}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-gray-300">{new Date(h.timestamp).toLocaleDateString('zh-TW')}</p>
                      <RotateCcw size={12} className="text-primary ml-auto mt-0.5" />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {step === 'input' && !showHistory && (
            <div className="space-y-4 animate-fade-in">
              {/* Industry Picker */}
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">選擇產業</label>
                <button
                  onClick={() => setShowIndustryPicker(!showIndustryPicker)}
                  className="w-full bg-white rounded-xl px-4 py-3 flex items-center justify-between shadow-sm active:scale-[0.98] transition-transform"
                >
                  <span className={industry ? 'text-gray-800 font-medium text-sm' : 'text-gray-400 text-sm'}>
                    {industry || '點選選擇產業...'}
                  </span>
                  <ChevronDown size={18} className={`text-gray-400 transition-transform ${showIndustryPicker ? 'rotate-180' : ''}`} />
                </button>
                {showIndustryPicker && (
                  <div className="mt-2 bg-white rounded-xl shadow-lg py-1 max-h-48 overflow-y-auto animate-fade-in">
                    {INDUSTRIES.map(ind => (
                      <button
                        key={ind}
                        onClick={() => handleIndustrySelect(ind)}
                        className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${
                          industry === ind ? 'bg-primary/5 text-primary font-semibold' : 'text-gray-700 active:bg-gray-50'
                        }`}
                      >
                        {ind}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Companies */}
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">標竿公司</label>
                <div className="space-y-2">
                  {companies.map((c, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Building2 className="text-primary" size={14} />
                      </div>
                      <input
                        value={c}
                        onChange={(e) => updateCompany(idx, e.target.value)}
                        placeholder={`標竿公司 ${idx + 1}`}
                        className="flex-1 bg-white rounded-xl px-3 py-2.5 text-sm outline-none shadow-sm focus:ring-2 focus:ring-primary/20"
                      />
                      {companies.length > 1 && (
                        <button onClick={() => removeCompany(idx)} className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-300 active:text-red-400">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {companies.length < 5 && (
                  <button onClick={addCompany} className="btn-ghost mt-2 px-2 py-1 text-xs font-medium gap-1 active:scale-95">
                    <Plus size={14} /> 新增公司
                  </button>
                )}
              </div>

              {/* Run Button */}
              <button
                onClick={runBenchmark}
                disabled={!industry || companies.filter(c => c.trim()).length === 0 || loading}
                className="btn-primary w-full py-3.5 font-semibold rounded-xl active:scale-[0.98] transition-transform disabled:opacity-50 gap-2 shadow-md shadow-primary/20"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    AI 分析中...
                  </>
                ) : (
                  <>
                    <Target size={18} />
                    開始標竿分析
                  </>
                )}
              </button>
            </div>
          )}

          {step === 'result' && result && (
            <div className="space-y-5 animate-fade-in">
              <button onClick={() => { setStep('input'); setResult(null); }} className="text-xs text-primary font-medium flex items-center gap-1 mb-2 active:scale-95">
                <ArrowRight size={14} className="rotate-180" /> 重新設定
              </button>

              {/* Summary */}
              {result.summary && (
                <div className="bg-gradient-to-br from-primary/5 to-secondary/5 rounded-2xl p-4 border border-primary/10">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-bold text-gray-800 text-sm">分析摘要</h4>
                    <button
                      onClick={insertSummary}
                      className="text-[10px] px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium flex items-center gap-1 active:scale-95"
                    >
                      <FileText size={10} /> 插入
                    </button>
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed">{result.summary}</p>
                </div>
              )}

              {/* Comparison Table */}
              {result.comparisonTable && (
                <div className="card overflow-hidden">
                  <div className="px-4 pt-4 pb-2 flex items-center justify-between">
                    <h4 className="font-bold text-gray-800 text-sm">策略對照表</h4>
                    <button
                      onClick={insertTable}
                      className="text-[10px] px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium flex items-center gap-1 active:scale-95"
                    >
                      <FileText size={10} /> 插入章節
                    </button>
                  </div>
                  <div className="overflow-x-auto px-2 pb-3">
                    <table className="w-full min-w-[500px] text-[11px]">
                      <thead>
                        <tr className="border-b border-gray-100">
                          {result.comparisonTable.headers.map((h, i) => (
                            <th key={i} className={`px-2 py-2 text-left font-semibold ${i === 0 ? 'text-gray-600' : 'text-primary'}`}>
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {result.comparisonTable.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="border-b border-gray-50">
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className={`px-2 py-2 ${cIdx === 0 ? 'font-medium text-gray-700' : 'text-gray-600'}`}>
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Gap Analysis */}
              {result.gapAnalysis && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-bold text-gray-800 text-sm">差距分析</h4>
                    <button
                      onClick={insertGapAnalysis}
                      className="text-[10px] px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium flex items-center gap-1 active:scale-95"
                    >
                      <FileText size={10} /> 插入章節
                    </button>
                  </div>
                  <div className="space-y-2">
                    {result.gapAnalysis.map((gap, i) => (
                      <div key={i} className="bg-white rounded-xl p-3 shadow-sm animate-slide-right" style={{ animationDelay: `${i * 100}ms` }}>
                        <div className="flex items-center justify-between mb-1">
                          <h5 className="font-semibold text-gray-800 text-xs">{gap.area}</h5>
                          <span className={`badge text-[10px] font-medium ${priorityColor(gap.priority)}`}>
                            {gap.priority}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 mb-1">
                          <span className="font-medium text-gray-600">標竿：</span>{gap.benchmark}
                        </p>
                        <p className="text-[11px] text-gray-500">
                          <span className="font-medium text-gray-600">差距：</span>{gap.currentGap}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommendations */}
              {result.recommendations && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-bold text-gray-800 text-sm">可執行推薦</h4>
                    <button
                      onClick={() => insertAsBullets(result.recommendations)}
                      className="text-[10px] px-2.5 py-1 rounded-full bg-secondary/10 text-secondary font-medium flex items-center gap-1 active:scale-95"
                    >
                      <ListChecks size={10} /> 全部插入
                    </button>
                  </div>
                  <div className="space-y-2">
                    {result.recommendations.map((rec, i) => (
                      <div key={i} className="bg-white rounded-xl p-3 shadow-sm animate-slide-right" style={{ animationDelay: `${i * 80}ms` }}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            <h5 className="font-semibold text-gray-800 text-xs mb-1">{rec.title}</h5>
                            <p className="text-[11px] text-gray-500 leading-relaxed">{rec.description}</p>
                            <div className="flex gap-2 mt-2">
                              <span className="badge text-[10px] bg-blue-50 text-blue-600 font-medium">
                                {timelineIcon(rec.timeline)} {rec.timeline}
                              </span>
                              <span className={`text-[10px] ${impactColor(rec.impact)}`}>
                                影響：{rec.impact}
                              </span>
                            </div>
                          </div>
                          <button
                            onClick={() => insertAsParagraph(rec)}
                            className="w-7 h-7 flex items-center justify-center rounded-lg bg-primary/10 text-primary flex-shrink-0 active:scale-90"
                          >
                            <ArrowRight size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
