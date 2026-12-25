import React, { useState, useEffect, useCallback } from 'react';
import { loadContext, saveContext, extractPlaceholders } from '../context';
import { PRIVACY_LEVELS, VIEWER_ROLES, maskForViewer } from '../trustLib';
import { storage } from '../backend/index.js';
import useModalDismiss from '../hooks/useModalDismiss';
import {
  X, Plus, Trash2, Target, Globe2, BarChart3, Heart,
  AlertTriangle, CheckCircle2, ChevronRight, Loader2,
  Edit3, Tag, Clock, Zap, ShieldCheck, Eye, Palette, ImagePlus
} from 'lucide-react';

const BRAND_COLORS = ['#1a4d2e', '#0f766e', '#1d4ed8', '#7c3aed', '#b45309', '#be123c', '#334155'];

export default function GlobalContextPanel({ visible, onClose, chapters, onNavigateToSection }) {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('context');
  const [editingField, setEditingField] = useState(null);
  const [newValue, setNewValue] = useState('');
  const [todoFilter, setTodoFilter] = useState('all');
  const [previewRole, setPreviewRole] = useState('board');
  const [logoUploading, setLogoUploading] = useState(false);
  const fileInputRef = React.useRef(null);

  useEffect(() => {
    if (visible) load();
  }, [visible]);

  const load = async () => {
    setLoading(true);
    const c = await loadContext();
    setCtx(c);
    setLoading(false);
  };

  const update = useCallback(async (field, value) => {
    const updated = { ...ctx, [field]: value };
    setCtx(updated);
    await saveContext(updated);
  }, [ctx]);

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoUploading(true);
    try {
      const { url } = await storage.upload(file, file.name || 'logo.png');
      update('logoUrl', url);
    } catch (err) {
      console.error('logo upload failed', err);
    }
    setLogoUploading(false);
  };

  const addToArray = (field) => {
    if (!newValue.trim()) return;
    const updated = [...(ctx[field] || []), newValue.trim()];
    update(field, updated);
    setNewValue('');
    setEditingField(null);
  };

  const removeFromArray = (field, idx) => {
    const updated = (ctx[field] || []).filter((_, i) => i !== idx);
    update(field, updated);
  };

  const todos = chapters ? extractPlaceholders(chapters) : [];
  const contentTodos = todos.filter(t => t.type === 'content');
  const dataTodos = todos.filter(t => t.type === 'data');
  const filteredTodos = todoFilter === 'all' ? todos : todos.filter(t => t.type === todoFilter);

  // Check completion against saved completedTodos
  const completedIds = ctx?.completedTodos || [];
  const markComplete = (todoId) => {
    const updated = [...completedIds, todoId];
    update('completedTodos', updated);
  };
  const unmarkComplete = (todoId) => {
    const updated = completedIds.filter(id => id !== todoId);
    update('completedTodos', updated);
  };

  useModalDismiss(visible, onClose);

  if (!visible) return null;

  const FIELDS = [
    { key: 'goals', label: '永續目標', icon: Target, color: 'text-emerald-500', bg: 'bg-emerald-50' },
    { key: 'scopes', label: '報告範疇', icon: Globe2, color: 'text-blue-500', bg: 'bg-blue-50' },
    { key: 'keyMetrics', label: '重要數據', icon: BarChart3, color: 'text-amber-500', bg: 'bg-amber-50' },
    { key: 'commitments', label: '承諾事項', icon: Heart, color: 'text-pink-500', bg: 'bg-pink-50' },
  ];

  return (
    <div
      className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="全域上下文"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg mx-3 bg-[rgb(var(--rgb-bg))] rounded-3xl animate-scale-in overflow-hidden flex flex-col"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)' }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleLogoUpload}
        />

        {/* Header */}
        <div className="bg-white px-5 pt-5 pb-3 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <Globe2 className="text-white" size={18} />
            </div>
            <div>
              <h3 className="font-display font-bold text-gray-800">全域上下文</h3>
              <p className="text-[10px] text-gray-400">跨章節記憶與待辦追蹤</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 active:bg-gray-200">
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        {/* Tabs */}
        <div className="bg-white flex border-b border-gray-100 flex-shrink-0">
          <button
            onClick={() => setTab('context')}
            className={`flex-1 py-2.5 text-sm font-medium relative ${tab === 'context' ? 'text-primary' : 'text-gray-400'}`}
          >
            全域記憶
            {tab === 'context' && <div className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-secondary rounded-full" />}
          </button>
          <button
            onClick={() => setTab('todos')}
            className={`flex-1 py-2.5 text-sm font-medium relative ${tab === 'todos' ? 'text-primary' : 'text-gray-400'}`}
          >
            <span className="flex items-center justify-center gap-1">
              待補清單
              {todos.length > 0 && (
                <span className="inline-flex w-5 h-5 items-center justify-center text-[10px] bg-red-500 text-white rounded-full font-bold">
                  {todos.length}
                </span>
              )}
            </span>
            {tab === 'todos' && <div className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-secondary rounded-full" />}
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto scrollbar-hide px-5 py-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 size={24} className="text-primary animate-spin" />
            </div>
          ) : tab === 'context' ? (
            <div className="space-y-4 animate-fade-in">
              {/* Company Info */}
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Tag className="text-primary" size={14} />
                  </div>
                  <h4 className="font-semibold text-gray-800 text-sm">基本資訊</h4>
                </div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">公司名稱</label>
                <input
                  value={ctx.companyName || ''}
                  onChange={(e) => update('companyName', e.target.value)}
                  className="w-full bg-gray-50 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="輸入公司名稱..."
                />
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1.5 block">產業類別</label>
                    <input
                      value={ctx.industry || ''}
                      onChange={(e) => update('industry', e.target.value)}
                      className="w-full bg-gray-50 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="例如：半導體"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1.5 block">報告年度</label>
                    <input
                      type="number"
                      value={ctx.reportYear || ''}
                      onChange={(e) => update('reportYear', parseInt(e.target.value) || '')}
                      className="w-full bg-gray-50 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>

                {/* Brand customization */}
                <div className="mt-4 pt-3 border-t border-gray-100">
                  <div className="flex items-center gap-2 mb-2.5">
                    <div className="w-7 h-7 rounded-lg bg-secondary/10 flex items-center justify-center">
                      <Palette className="text-secondary" size={14} />
                    </div>
                    <h4 className="font-semibold text-gray-800 text-sm">品牌客製化</h4>
                    <span className="text-[10px] text-gray-400 ml-auto">套用於匯出封面</span>
                  </div>

                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">公司標誌（Logo）</label>
                  <div className="flex items-center gap-3">
                    {ctx.logoUrl ? (
                      <img
                        src={ctx.logoUrl}
                        alt="logo"
                        className="w-14 h-14 rounded-xl object-contain bg-gray-50 border border-gray-100 p-1"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-gray-50 border border-dashed border-gray-200 flex items-center justify-center">
                        <ImagePlus size={20} className="text-gray-300" />
                      </div>
                    )}
                    <div className="flex flex-col gap-1.5">
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={logoUploading}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-xs font-medium rounded-lg active:scale-95 disabled:opacity-60"
                      >
                        {logoUploading ? <Loader2 size={12} className="animate-spin" /> : <ImagePlus size={12} />}
                        {ctx.logoUrl ? '更換標誌' : '上傳標誌'}
                      </button>
                      {ctx.logoUrl && (
                        <button
                          onClick={() => update('logoUrl', '')}
                          className="text-[11px] text-gray-400 active:text-red-400"
                        >
                          移除標誌
                        </button>
                      )}
                    </div>
                  </div>

                  <label className="text-xs font-medium text-gray-500 mt-3 mb-1.5 block">品牌主色</label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {BRAND_COLORS.map(c => (
                      <button
                        key={c}
                        onClick={() => update('brandColor', c)}
                        className={`w-8 h-8 rounded-full border-2 transition-all ${
                          (ctx.brandColor || '#1a4d2e') === c ? 'border-gray-800 scale-110' : 'border-transparent'
                        }`}
                        style={{ background: c }}
                        aria-label={`品牌色 ${c}`}
                      />
                    ))}
                    <input
                      type="color"
                      value={ctx.brandColor || '#1a4d2e'}
                      onChange={(e) => update('brandColor', e.target.value)}
                      className="w-8 h-8 rounded-full border border-gray-200 cursor-pointer"
                      title="自訂品牌色"
                    />
                  </div>
                </div>
              </div>

              {/* Array Fields */}
              {FIELDS.map(({ key, label, icon: Icon, color, bg }) => (
                <div key={key} className="card p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className={`w-7 h-7 rounded-lg ${bg} flex items-center justify-center`}>
                      <Icon className={color} size={14} />
                    </div>
                    <h4 className="font-semibold text-gray-800 text-sm">{label}</h4>
                    <span className="text-[10px] text-gray-400 ml-auto">{(ctx[key] || []).length} 項</span>
                  </div>

                  {(ctx[key] || []).length > 0 && (
                    <div className="space-y-1.5 mb-3">
                      {(ctx[key] || []).map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2 group">
                          <CheckCircle2 size={14} className={color} />
                          <span className="flex-1 text-xs text-gray-700">{item}</span>
                          <button onClick={() => removeFromArray(key, idx)} className="text-gray-300 active:text-red-400 opacity-0 group-active:opacity-100 transition-opacity">
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {editingField === key ? (
                    <div className="flex gap-2">
                      <input
                        value={newValue}
                        onChange={(e) => setNewValue(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') addToArray(key); }}
                        className="flex-1 bg-gray-50 rounded-lg px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-primary/20"
                        placeholder={`新增${label}...`}
                        autoFocus
                      />
                      <button
                        onClick={() => addToArray(key)}
                        className="px-3 py-2 bg-primary text-white text-xs rounded-lg font-medium active:scale-95"
                      >
                        新增
                      </button>
                      <button
                        onClick={() => { setEditingField(null); setNewValue(''); }}
                        className="px-2 py-2 text-gray-400 text-xs"
                      >
                        取消
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => { setEditingField(key); setNewValue(''); }}
                      className="flex items-center gap-1 text-xs text-primary font-medium active:scale-95"
                    >
                      <Plus size={14} /> 新增{label}
                    </button>
                  )}
                </div>
              ))}

              {/* Custom Fields */}
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-7 h-7 rounded-lg bg-violet-50 flex items-center justify-center">
                    <Edit3 className="text-violet-500" size={14} />
                  </div>
                  <h4 className="font-semibold text-gray-800 text-sm">自訂欄位</h4>
                  <span className="text-[10px] text-gray-400 ml-auto flex items-center gap-1">
                    <ShieldCheck size={11} className="text-emerald-500" /> 可設隱私分級
                  </span>
                </div>

                {(ctx.customFields || []).map((f, idx) => {
                  const level = f.privacyLevel || 'public';
                  const lvConf = PRIVACY_LEVELS.find(l => l.key === level) || PRIVACY_LEVELS[0];
                  const previewValue = maskForViewer(f.value, level, previewRole);
                  return (
                  <div key={idx} className="mb-2.5 bg-gray-50/60 rounded-xl p-2">
                    <div className="flex gap-2">
                      <input
                        value={f.label}
                        onChange={(e) => {
                          const updated = [...(ctx.customFields || [])];
                          updated[idx] = { ...updated[idx], label: e.target.value };
                          update('customFields', updated);
                        }}
                        className="w-24 bg-white rounded-lg px-2 py-1.5 text-[11px] font-medium outline-none"
                        placeholder="欄位名稱"
                      />
                      <input
                        value={f.value}
                        onChange={(e) => {
                          const updated = [...(ctx.customFields || [])];
                          updated[idx] = { ...updated[idx], value: e.target.value };
                          update('customFields', updated);
                        }}
                        className="flex-1 bg-white rounded-lg px-2 py-1.5 text-[11px] outline-none"
                        placeholder="內容..."
                      />
                      <button
                        onClick={() => {
                          const updated = (ctx.customFields || []).filter((_, i) => i !== idx);
                          update('customFields', updated);
                        }}
                        className="text-gray-300 active:text-red-400"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                      {PRIVACY_LEVELS.map(lv => (
                        <button
                          key={lv.key}
                          onClick={() => {
                            const updated = [...(ctx.customFields || [])];
                            updated[idx] = { ...updated[idx], privacyLevel: lv.key };
                            update('customFields', updated);
                          }}
                          className={`px-2 py-0.5 rounded-full text-[9px] font-semibold transition-all ${
                            level === lv.key ? `${lv.bg} ${lv.color} ring-1 ring-inset ring-current` : 'bg-white text-gray-400'
                          }`}
                        >
                          {lv.short}
                        </button>
                      ))}
                    </div>
                    {previewRole !== 'board' && f.value && (
                      <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-gray-400">
                        <Eye size={10} />
                        <span>此身分看到：<span className="text-gray-600 font-mono">{previewValue}</span></span>
                      </div>
                    )}
                  </div>
                  );
                })}

                <button
                  onClick={() => {
                    const updated = [...(ctx.customFields || []), { label: '', value: '', privacyLevel: 'public' }];
                    update('customFields', updated);
                  }}
                  className="flex items-center gap-1 text-xs text-violet-500 font-medium active:scale-95"
                >
                  <Plus size={14} /> 新增自訂欄位
                </button>

                {(ctx.customFields || []).length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <p className="text-[10px] font-semibold text-gray-500 mb-1.5">預覽身分（模擬不同讀者看到的內容）</p>
                    <div className="flex gap-1.5 flex-wrap">
                      {VIEWER_ROLES.map(r => (
                        <button
                          key={r.key}
                          onClick={() => setPreviewRole(r.key)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold transition-all ${
                            previewRole === r.key ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Context Summary */}
              <div className="bg-gradient-to-br from-primary/5 to-secondary/5 rounded-2xl p-4 border border-primary/10">
                <div className="flex items-center gap-2 mb-2">
                  <Zap size={14} className="text-primary" />
                  <h4 className="font-semibold text-gray-700 text-xs">上下文摘要</h4>
                </div>
                <p className="text-[11px] text-gray-500 leading-relaxed">
                  AI 撰寫時會自動參考以上所有資訊，確保各章節內容一致，包含公司名稱、產業、目標、數據與承諾事項。
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 animate-fade-in">
              {/* Todo Filters */}
              <div className="flex gap-2 mb-1">
                {[
                  { key: 'all', label: `全部 (${todos.length})` },
                  { key: 'content', label: `待補寫 (${contentTodos.length})` },
                  { key: 'data', label: `待回填 (${dataTodos.length})` },
                ].map(f => (
                  <button
                    key={f.key}
                    onClick={() => setTodoFilter(f.key)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-medium transition-all ${
                      todoFilter === f.key
                        ? 'bg-primary text-white'
                        : 'bg-white text-gray-500 shadow-sm'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {filteredTodos.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-50 flex items-center justify-center">
                    <CheckCircle2 className="text-green-500" size={28} />
                  </div>
                  <p className="text-gray-600 font-medium text-sm">
                    {todoFilter === 'all' ? '所有內容已完成！' : '此類別無待辦項目'}
                  </p>
                  <p className="text-gray-400 text-xs mt-1">
                    使用 [待補寫] 或 [待回填] 標記需要補充的位置
                  </p>
                </div>
              ) : (
                <>
                  <p className="text-xs text-gray-400 mb-1">
                    偵測到 {filteredTodos.length} 個待補位置，點擊可跳轉至該段落
                  </p>
                  {filteredTodos.map((todo, i) => {
                    const isCompleted = completedIds.includes(todo.id);
                    return (
                      <div
                        key={todo.id}
                        className={`bg-white rounded-xl shadow-sm overflow-hidden animate-scale-in ${isCompleted ? 'opacity-50' : ''}`}
                        style={{ animationDelay: `${i * 40}ms` }}
                      >
                        <div className="flex items-start gap-2 p-3">
                          <button
                            onClick={() => isCompleted ? unmarkComplete(todo.id) : markComplete(todo.id)}
                            className={`w-5 h-5 rounded-full border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-colors ${
                              isCompleted ? 'border-green-500 bg-green-500' : 'border-gray-300'
                            }`}
                          >
                            {isCompleted && <CheckCircle2 size={12} className="text-white" />}
                          </button>
                          <button
                            onClick={() => {
                              onNavigateToSection?.(todo.chapterIdx, todo.sectionId);
                              onClose();
                            }}
                            className="flex-1 text-left min-w-0"
                          >
                            <div className="flex items-center gap-2 mb-1">
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                                todo.type === 'data' ? 'bg-amber-50 text-amber-600' : 'bg-orange-50 text-orange-600'
                              }`}>
                                {todo.type === 'data' ? '待回填數據' : '待補寫內容'}
                              </span>
                            </div>
                            <p className={`text-xs font-medium text-gray-800 ${isCompleted ? 'line-through' : ''}`}>
                              {todo.match}
                            </p>
                            <p className="text-[10px] text-gray-400 mt-0.5 truncate">
                              {todo.chapterTitle} › {todo.sectionTitle}
                            </p>
                          </button>
                          <ChevronRight size={14} className="text-gray-300 mt-1 flex-shrink-0" />
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
