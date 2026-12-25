import React, { useState } from 'react';
import { ai } from '../backend/index.js';
import ChartRenderer from './ChartRenderer';
import useModalDismiss from '../hooks/useModalDismiss';
import {
  X, Loader2, BarChart3, TrendingUp, PieChart as PieChartIcon,
  Sparkles, ArrowRight, FileText, Plus, Trash2, Edit3
} from 'lucide-react';

const CHART_TYPES = [
  { key: 'bar', label: '長條圖', icon: BarChart3 },
  { key: 'line', label: '折線圖', icon: TrendingUp },
  { key: 'pie', label: '圓餅圖', icon: PieChartIcon },
];

const QUICK_EXAMPLES = [
  '過去五年碳排放量變化趨勢',
  '各部門能源消耗比例分布',
  '再生能源使用率與目標對比',
  '員工多元性別比例統計',
  '廢棄物回收率年度變化',
  '供應商永續評鑑等級分布',
];

export default function ChartModal({ visible, onClose, onInsertChart, sectionTitle }) {
  const [chartType, setChartType] = useState('bar');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [chart, setChart] = useState(null);
  const [step, setStep] = useState('input');
  const [editMode, setEditMode] = useState(false);

  const generateChart = async () => {
    if (!description.trim()) return;
    setLoading(true);
    try {
      const prompt = `你是 ESG 永續報告的數據視覺化專家。根據以下描述產出圖表資料：

描述：${description}
圖表類型：${chartType === 'bar' ? '長條圖' : chartType === 'line' ? '折線圖' : '圓餅圖'}
${sectionTitle ? `所在段落：${sectionTitle}` : ''}

請用以下 JSON 格式回覆（不要加 markdown 標記）：
{
  "title": "圖表標題",
  "type": "${chartType}",
  "source": "資料來源說明",
  "unit": "單位（例如：噸CO2e、%、千元）",
  "data": [
    {"label": "標籤1", "value": 數值1},
    {"label": "標籤2", "value": 數值2},
    {"label": "標籤3", "value": 數值3}
  ],
  "insight": "一句話的數據洞察"
}

請確保：
1. 數值要合理且專業
2. 標籤簡潔
3. 資料來源要具體
4. 用繁體中文
5. data 陣列有 3-8 個項目
6. insight 要有價值的洞察`;

      const res = await ai.run(prompt, { skipTone: true });
      const text = res.text || '';
      let parsed;
      try {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
      } catch (e) {
        parsed = {
          title: '數據圖表',
          type: chartType,
          source: '使用者提供',
          unit: '',
          data: [
            { label: '項目 A', value: 30 },
            { label: '項目 B', value: 50 },
            { label: '項目 C', value: 20 },
          ],
          insight: '',
        };
      }
      if (parsed) {
        parsed.type = chartType;
        setChart(parsed);
        setStep('preview');
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const regenerateWithUpdate = async (updateDescription) => {
    if (!updateDescription?.trim()) return;
    setLoading(true);
    try {
      const prompt = `你是 ESG 永續報告的數據視覺化專家。請根據以下指示修改圖表數據：

原始圖表：${JSON.stringify(chart)}
修改指示：${updateDescription}

請用相同的 JSON 格式回覆（不要加 markdown 標記）：
{
  "title": "圖表標題",
  "type": "${chart.type}",
  "source": "資料來源說明",
  "unit": "單位",
  "data": [...],
  "insight": "一句話的數據洞察"
}

用繁體中文回答。`;

      const res = await ai.run(prompt, { skipTone: true });
      const text = res.text || '';
      try {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          parsed.type = chart.type;
          setChart(parsed);
        }
      } catch (e) {
        console.error(e);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const addDataPoint = () => {
    if (!chart) return;
    setChart({
      ...chart,
      data: [...chart.data, { label: `項目 ${chart.data.length + 1}`, value: 0 }],
    });
  };

  const removeDataPoint = (idx) => {
    if (!chart || chart.data.length <= 2) return;
    setChart({
      ...chart,
      data: chart.data.filter((_, i) => i !== idx),
    });
  };

  const handleInsert = () => {
    if (chart) {
      onInsertChart(chart);
      onClose();
      resetState();
    }
  };

  const resetState = () => {
    setChart(null);
    setStep('input');
    setDescription('');
    setEditMode(false);
  };

  const handleClose = () => {
    onClose();
    resetState();
  };

  useModalDismiss(visible, handleClose);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="數據圖表"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg mx-3 bg-[rgb(var(--rgb-bg))] rounded-3xl animate-scale-in overflow-hidden flex flex-col"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
      >
        {/* Header */}
        <div className="bg-white px-5 pt-5 pb-3 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
              <BarChart3 className="text-white" size={18} />
            </div>
            <div>
              <h3 className="font-display font-bold text-gray-800">數據圖表</h3>
              <p className="text-[10px] text-gray-400">描述數據，自動生成圖表</p>
            </div>
          </div>
          <button onClick={handleClose} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 active:bg-gray-200">
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto scrollbar-hide px-5 py-4">
          {step === 'input' && (
            <div className="space-y-4 animate-fade-in">
              {/* Chart Type */}
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">圖表類型</label>
                <div className="flex gap-2">
                  {CHART_TYPES.map(ct => {
                    const Icon = ct.icon;
                    return (
                      <button
                        key={ct.key}
                        onClick={() => setChartType(ct.key)}
                        className={`flex-1 flex flex-col items-center gap-1.5 py-3 rounded-xl transition-all ${
                          chartType === ct.key
                            ? 'bg-primary text-white shadow-md shadow-primary/20'
                            : 'bg-white text-gray-500 shadow-sm'
                        }`}
                      >
                        <Icon size={20} />
                        <span className="text-xs font-medium">{ct.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">數據描述</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full bg-white rounded-xl px-4 py-3 text-sm outline-none shadow-sm focus:ring-2 focus:ring-primary/20 resize-none"
                  placeholder="描述您想呈現的數據，例如：&#10;「過去五年碳排放量變化趨勢，從2019年的50,000噸逐年降低至2023年的35,000噸」"
                />
              </div>

              {/* Quick Examples */}
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-2 block">快速範例</label>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_EXAMPLES.map((ex, i) => (
                    <button
                      key={i}
                      onClick={() => setDescription(ex)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-medium transition-all ${
                        description === ex
                          ? 'bg-primary text-white'
                          : 'bg-white text-gray-600 shadow-sm active:scale-[0.98]'
                      }`}
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>

              {/* Generate Button */}
              <button
                onClick={generateChart}
                disabled={!description.trim() || loading}
                className="w-full py-3.5 bg-gradient-to-r from-amber-400 to-orange-500 text-white font-semibold rounded-xl active:scale-[0.98] transition-transform disabled:opacity-50 flex items-center justify-center gap-2 shadow-md"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    AI 生成中...
                  </>
                ) : (
                  <>
                    <Sparkles size={18} />
                    生成圖表
                  </>
                )}
              </button>
            </div>
          )}

          {step === 'preview' && chart && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center justify-between">
                <button onClick={() => { setStep('input'); setChart(null); }} className="text-xs text-primary font-medium flex items-center gap-1 active:scale-95">
                  <ArrowRight size={14} className="rotate-180" /> 重新生成
                </button>
                <button
                  onClick={() => setEditMode(!editMode)}
                  className={`text-xs px-3 py-1 rounded-full font-medium flex items-center gap-1 active:scale-95 ${
                    editMode ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  <Edit3 size={12} /> {editMode ? '完成' : '編輯'}
                </button>
              </div>

              {/* Chart Preview */}
              <ChartRenderer chart={chart} />

              {/* Insight */}
              {chart.insight && (
                <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-3 border border-amber-100">
                  <p className="text-[11px] text-amber-700 leading-relaxed">
                    💡 <span className="font-medium">洞察：</span>{chart.insight}
                  </p>
                </div>
              )}

              {/* Edit Data */}
              {editMode && (
                <div className="card p-4 animate-fade-in">
                  <h4 className="font-semibold text-gray-800 text-sm mb-1">編輯數據</h4>
                  <p className="text-[10px] text-gray-400 mb-3">直接修改標籤與數值</p>

                  {/* Title & Source */}
                  <div className="space-y-2 mb-3">
                    <input
                      value={chart.title || ''}
                      onChange={(e) => setChart({ ...chart, title: e.target.value })}
                      className="w-full bg-gray-50 rounded-lg px-3 py-2 text-xs font-medium outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="圖表標題"
                    />
                    <div className="flex gap-2">
                      <input
                        value={chart.source || ''}
                        onChange={(e) => setChart({ ...chart, source: e.target.value })}
                        className="flex-1 bg-gray-50 rounded-lg px-3 py-2 text-xs outline-none"
                        placeholder="資料來源"
                      />
                      <input
                        value={chart.unit || ''}
                        onChange={(e) => setChart({ ...chart, unit: e.target.value })}
                        className="w-24 bg-gray-50 rounded-lg px-3 py-2 text-xs outline-none"
                        placeholder="單位"
                      />
                    </div>
                  </div>

                  {/* Data Points */}
                  <div className="space-y-1.5">
                    {chart.data.map((d, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <input
                          value={d.label}
                          onChange={(e) => {
                            const updated = { ...chart, data: chart.data.map((dd, ii) => ii === i ? { ...dd, label: e.target.value } : dd) };
                            setChart(updated);
                          }}
                          className="flex-1 bg-gray-50 rounded-lg px-2 py-1.5 text-xs outline-none"
                        />
                        <input
                          type="number"
                          value={d.value}
                          onChange={(e) => {
                            const updated = { ...chart, data: chart.data.map((dd, ii) => ii === i ? { ...dd, value: parseFloat(e.target.value) || 0 } : dd) };
                            setChart(updated);
                          }}
                          className="w-20 bg-gray-50 rounded-lg px-2 py-1.5 text-xs outline-none text-right"
                        />
                        <button
                          onClick={() => removeDataPoint(i)}
                          className="text-gray-300 active:text-red-400"
                          disabled={chart.data.length <= 2}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button onClick={addDataPoint} className="btn-ghost mt-2 px-2 py-1 gap-1 text-xs font-medium active:scale-95">
                    <Plus size={14} /> 新增數據
                  </button>

                  {/* Chart Type Switch */}
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <p className="text-[10px] text-gray-400 mb-2">切換圖表類型</p>
                    <div className="flex gap-2">
                      {CHART_TYPES.map(ct => {
                        const Icon = ct.icon;
                        return (
                          <button
                            key={ct.key}
                            onClick={() => setChart({ ...chart, type: ct.key })}
                            className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-medium ${
                              chart.type === ct.key ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500'
                            }`}
                          >
                            <Icon size={12} /> {ct.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* AI Update */}
              {!editMode && (
                <AIUpdateInput
                  loading={loading}
                  onSubmit={regenerateWithUpdate}
                />
              )}

              {/* Insert Button */}
              <button
                onClick={handleInsert}
                disabled={loading}
                className="btn-primary w-full py-3.5 font-semibold rounded-xl active:scale-[0.98] transition-transform gap-2 shadow-md shadow-primary/20 disabled:opacity-50"
              >
                <FileText size={18} />
                插入章節
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AIUpdateInput({ loading, onSubmit }) {
  const [value, setValue] = useState('');

  return (
    <div className="bg-white rounded-xl p-3 shadow-sm">
      <p className="text-[10px] text-gray-400 mb-2">用自然語言修改圖表</p>
      <div className="flex gap-2">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && value.trim()) {
              onSubmit(value);
              setValue('');
            }
          }}
          className="flex-1 bg-gray-50 rounded-lg px-3 py-2 text-xs outline-none"
          placeholder="例如：把數值改為百分比…"
        />
        <button
          onClick={() => { if (value.trim()) { onSubmit(value); setValue(''); } }}
          disabled={!value.trim() || loading}
          className="px-3 py-2 bg-amber-500 text-white text-xs rounded-lg font-medium active:scale-95 disabled:opacity-50"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
        </button>
      </div>
    </div>
  );
}
