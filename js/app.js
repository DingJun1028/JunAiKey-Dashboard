/**
 * JunAiKey Dashboard - 主應用程式
 * 遵循最佳實踐：模組化、狀態管理、錯誤處理、無障礙性
 */

import { 
  ThemeManager, 
  Store, 
  Storage, 
  debounce, 
  throttle,
  formatDate,
  formatRelativeTime,
  announceToScreenReader,
  handleError,
  PerformanceMonitor,
  registerServiceWorker,
  isOnline,
  onOnlineStatusChange
} from './utils.js';

// ==================== 初始狀態 ====================
const initialState = {
  modules: [],
  kpiData: {
    activeAgents: 0,
    successRate: 0,
    avgResponseTime: 0,
    systemLoad: 0
  },
  dataHistory: [],
  isLoading: true,
  isOnline: navigator.onLine,
  lastUpdate: null
};

// ==================== 全域狀態存儲 ====================
export const dashboardStore = new Store(initialState);

// 訂閱狀態變化並更新 DOM
dashboardStore.subscribe((state) => {
  const loadingState = document.getElementById('loading-state');
  const errorState = document.getElementById('error-state');
  const dashboardContent = document.getElementById('dashboard-content');
  
  if (loadingState) {
    state.isLoading ? loadingState.classList.remove('hidden') : loadingState.classList.add('hidden');
  }
  
  if (errorState) {
    if (state.error) {
      errorState.classList.remove('hidden');
      const errorMsgEl = document.getElementById('error-message') || errorState.querySelector('.error-message');
      if (errorMsgEl) errorMsgEl.textContent = state.error;
    } else {
      errorState.classList.add('hidden');
    }
  }
  
  if (dashboardContent) {
    state.isLoading || state.error ? dashboardContent.classList.add('hidden') : dashboardContent.classList.remove('hidden');
  }
});

// ==================== 模組數據模擬 ====================
function generateModuleData() {
  return [
    { id: 'perception', name: 'OmniPerception', cnName: '萬能感知', emoji: '👁️', status: 'active', load: Math.floor(Math.random() * 100), desc: '多模態感知與環境理解', services: ['視覺識別', '語音辨識', '感測器融合'], metrics: { tasks: Math.floor(Math.random() * 1000), success: (90 + Math.random() * 10).toFixed(1), avgTime: `${Math.floor(Math.random() * 500)}ms` } },
    { id: 'cognition', name: 'OmniCognition', cnName: '萬能認知', emoji: '🧠', status: 'active', load: Math.floor(Math.random() * 100), desc: '知識推理與決策制定', services: ['邏輯推理', '知識圖譜', '決策引擎'], metrics: { tasks: Math.floor(Math.random() * 1000), success: (90 + Math.random() * 10).toFixed(1), avgTime: `${Math.floor(Math.random() * 500)}ms` } },
    { id: 'action', name: 'OmniAction', cnName: '萬能行動', emoji: '⚡', status: 'active', load: Math.floor(Math.random() * 100), desc: '行動執行與工具調用', services: ['API 整合', '自動化腳本', '機器人控制'], metrics: { tasks: Math.floor(Math.random() * 1000), success: (90 + Math.random() * 10).toFixed(1), avgTime: `${Math.floor(Math.random() * 500)}ms` } },
    { id: 'memory', name: 'OmniMemory', cnName: '萬能記憶', emoji: '💾', status: 'active', load: Math.floor(Math.random() * 100), desc: '長期記憶與上下文管理', services: ['向量資料庫', '語義檢索', '記憶壓縮'], metrics: { tasks: Math.floor(Math.random() * 1000), success: (90 + Math.random() * 10).toFixed(1), avgTime: `${Math.floor(Math.random() * 500)}ms` } },
    { id: 'learning', name: 'OmniLearning', cnName: '萬能學習', emoji: '📚', status: 'active', load: Math.floor(Math.random() * 100), desc: '持續學習與自我優化', services: ['微調訓練', '遷移學習', '元學習'], metrics: { tasks: Math.floor(Math.random() * 1000), success: (90 + Math.random() * 10).toFixed(1), avgTime: `${Math.floor(Math.random() * 500)}ms` } },
    { id: 'communication', name: 'OmniComm', cnName: '萬能溝通', emoji: '💬', status: 'active', load: Math.floor(Math.random() * 100), desc: '多語言對話與人機互動', services: ['多語翻譯', '情感分析', '對話管理'], metrics: { tasks: Math.floor(Math.random() * 1000), success: (90 + Math.random() * 10).toFixed(1), avgTime: `${Math.floor(Math.random() * 500)}ms` } },
    { id: 'creation', name: 'OmniCreation', cnName: '萬能創造', emoji: '🎨', status: 'active', load: Math.floor(Math.random() * 100), desc: '內容生成與創意輔助', services: ['文字生成', '圖像合成', '音樂創作'], metrics: { tasks: Math.floor(Math.random() * 1000), success: (90 + Math.random() * 10).toFixed(1), avgTime: `${Math.floor(Math.random() * 500)}ms` } },
    { id: 'analysis', name: 'OmniAnalysis', cnName: '萬能分析', emoji: '📊', status: 'active', load: Math.floor(Math.random() * 100), desc: '數據分析與洞察提取', services: ['統計分析', '趨勢預測', '異常檢測'], metrics: { tasks: Math.floor(Math.random() * 1000), success: (90 + Math.random() * 10).toFixed(1), avgTime: `${Math.floor(Math.random() * 500)}ms` } },
    { id: 'security', name: 'OmniSecurity', cnName: '萬能安全', emoji: '🔒', status: 'active', load: Math.floor(Math.random() * 100), desc: '安全防護與隱私保護', services: ['威脅檢測', '加密通訊', '存取控制'], metrics: { tasks: Math.floor(Math.random() * 1000), success: (90 + Math.random() * 10).toFixed(1), avgTime: `${Math.floor(Math.random() * 500)}ms` } },
    { id: 'integration', name: 'OmniIntegration', cnName: '萬能整合', emoji: '🔗', status: 'active', load: Math.floor(Math.random() * 100), desc: '系統整合與協同作業', services: ['API 網關', '事件匯流排', '服務網格'], metrics: { tasks: Math.floor(Math.random() * 1000), success: (90 + Math.random() * 10).toFixed(1), avgTime: `${Math.floor(Math.random() * 500)}ms` } },
    { id: 'optimization', name: 'OmniOptimization', cnName: '萬能優化', emoji: '⚙️', status: 'active', load: Math.floor(Math.random() * 100), desc: '效能優化與資源調度', services: ['負載平衡', '快取策略', '資源分配'], metrics: { tasks: Math.floor(Math.random() * 1000), success: (90 + Math.random() * 10).toFixed(1), avgTime: `${Math.floor(Math.random() * 500)}ms` } },
    { id: 'aichat', name: 'OmniAIChat', cnName: 'AI 對話測試', emoji: '🤖', status: 'active', load: Math.floor(Math.random() * 100), desc: '直接調用真實 AI API', services: ['OpenAI GPT-4o', 'Anthropic Claude', 'Google Gemini'], metrics: { tasks: Math.floor(Math.random() * 1000), success: (90 + Math.random() * 10).toFixed(1), avgTime: `${Math.floor(Math.random() * 500)}ms` } },
    { id: 'vision', name: 'OmniVision', cnName: '萬能視覺', emoji: '👁️‍🗨️', status: 'beta', load: Math.floor(Math.random() * 100), desc: '圖像與影片分析', services: ['物件檢測', '場景理解', 'OCR 識別'], metrics: { tasks: Math.floor(Math.random() * 1000), success: (90 + Math.random() * 10).toFixed(1), avgTime: `${Math.floor(Math.random() * 500)}ms` } }
  ];
}

// ==================== KPI 數據更新 ====================
function updateKPIData(modules) {
  const activeModules = modules.filter(m => m.status === 'active');
  const totalTasks = modules.reduce((sum, m) => sum + m.metrics.tasks, 0);
  const avgSuccess = modules.reduce((sum, m) => sum + parseFloat(m.metrics.success), 0) / modules.length;
  const avgLoad = modules.reduce((sum, m) => sum + m.load, 0) / modules.length;

  return {
    activeAgents: activeModules.length,
    successRate: avgSuccess.toFixed(1),
    avgResponseTime: `${Math.floor(totalTasks / modules.length)}ms`,
    systemLoad: Math.floor(avgLoad)
  };
}

// ==================== 渲染函數（純函數）====================
function createKPICard(title, value, icon, trend = null) {
  const trendHTML = trend ? `
    <div class="text-xs ${trend > 0 ? 'text-success' : 'text-danger'} flex items-center mt-2">
      <span>${trend > 0 ? '↑' : '↓'} ${Math.abs(trend)}%</span>
    </div>
  ` : '';

  return `
    <article class="bg-surface rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow" role="region" aria-label="${title}">
      <div class="flex items-start justify-between mb-2">
        <span class="text-2xl" aria-hidden="true">${icon}</span>
        <span class="text-xs text-text-secondary">${formatDate(new Date())}</span>
      </div>
      <h3 class="text-sm font-medium text-text-secondary mb-1">${title}</h3>
      <p class="text-2xl font-bold text-text">${value}</p>
      ${trendHTML}
    </article>
  `;
}

// 模組狀態的標籤與顏色（渲染與就地更新共用）
const statusColors = {
  active: 'bg-success',
  beta: 'bg-warning',
  maintenance: 'bg-danger',
  offline: 'bg-text-secondary'
};

const statusLabels = {
  active: '運行中',
  beta: '測試中',
  maintenance: '維護中',
  offline: '離線'
};

function createModuleCard(module) {
  return `
    <article class="module-card bg-surface rounded-lg shadow-md p-6 hover:shadow-lg transition-all cursor-pointer transform hover:-translate-y-1 flex flex-col h-full" 
             data-module-id="${module.id}"
             tabindex="0"
             role="button"
             aria-label="${module.name} - ${module.cnName}"
             aria-describedby="module-desc-${module.id}">
      <div class="flex items-start justify-between gap-3 mb-4 flex-wrap">
        <div class="flex items-start gap-3 min-w-0 flex-1">
          <span class="text-4xl leading-none shrink-0" aria-hidden="true">${module.emoji}</span>
          <div class="min-w-0">
            <h3 class="text-base font-semibold text-text leading-snug whitespace-nowrap">${module.name}</h3>
            <p class="text-sm text-text-secondary">${module.cnName}</p>
          </div>
        </div>
        <span data-field="status" class="${statusColors[module.status]} text-white text-xs px-2 py-1 rounded-full whitespace-nowrap shrink-0" role="status">
          ${statusLabels[module.status]}
        </span>
      </div>
      
      <p id="module-desc-${module.id}" class="text-sm text-text-secondary mb-4">${module.desc}</p>
      
      <p data-field="hint" class="hidden text-xs text-primary mb-2" role="status"></p>
      
      <div class="space-y-2 mb-4 min-h-[3.25rem]">
        ${module.services.map(service => `
          <span class="inline-block bg-bg text-text-secondary text-xs px-2 py-1 rounded mr-2 mb-1">${service}</span>
        `).join('')}
      </div>
      
      <div class="mt-auto mb-3">
        <div class="flex justify-between text-xs mb-1">
          <span class="text-text-secondary">系統負載</span>
          <span class="text-text" data-field="load">${module.load}%</span>
        </div>
        <div class="w-full bg-bg rounded-full h-2 overflow-hidden" role="progressbar" data-field="bar" aria-valuenow="${module.load}" aria-valuemin="0" aria-valuemax="100">
          <div data-field="bar-fill" class="h-full rounded-full transition-all duration-500 ${getLoadColor(module.load)}" style="width: ${module.load}%"></div>
        </div>
      </div>
      
      <div class="grid grid-cols-3 gap-2 pt-3 border-t border-border">
        <div class="text-center">
          <p class="text-xs text-text-secondary">任務數</p>
          <p class="text-sm font-semibold text-text" data-field="tasks">${module.metrics.tasks}</p>
        </div>
        <div class="text-center">
          <p class="text-xs text-text-secondary">成功率</p>
          <p class="text-sm font-semibold text-success" data-field="success">${module.metrics.success}%</p>
        </div>
        <div class="text-center">
          <p class="text-xs text-text-secondary">回應時間</p>
          <p class="text-sm font-semibold text-text" data-field="avgTime">${module.metrics.avgTime}</p>
        </div>
      </div>
    </article>
  `;
}

function getLoadColor(load) {
  if (load < 50) return 'bg-success';
  if (load < 80) return 'bg-warning';
  return 'bg-danger';
}

// ==================== DOM 操作 ====================
function renderKPIs(kpiData) {
  const kpiContainer = document.getElementById('kpi-container');
  if (!kpiContainer) return;

  kpiContainer.innerHTML = `
    ${createKPICard('活躍代理', kpiData.activeAgents, '🤖', 12)}
    ${createKPICard('任務成功率', `${kpiData.successRate}%`, '✅', 2.5)}
    ${createKPICard('平均回應時間', kpiData.avgResponseTime, '⚡', -5)}
    ${createKPICard('系統負載', `${kpiData.systemLoad}%`, '📊', -1)}
  `;
}

function renderModules(modules) {
  const moduleGrid = document.getElementById('module-grid');
  if (!moduleGrid) return;

  // 首次（或模組數量變動）才整格重建；其餘就地更新，避免焦點與動畫被重置
  const needsRebuild = moduleGrid.children.length !== modules.length;
  if (needsRebuild) {
    moduleGrid.innerHTML = modules.map(createModuleCard).join('');
    moduleGrid.querySelectorAll('.module-card').forEach(card => {
      card.addEventListener('click', handleModuleClick);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleModuleClick.call(card);
        }
      });
    });
  } else {
    modules.forEach(module => patchModuleCard(module));
  }

  // 更新模組計數與更新時間
  const countEl = document.getElementById('module-count');
  if (countEl) countEl.textContent = `共 ${modules.length} 個模組`;
  updateTimestamp();
}

// 就地更新單張卡片的動態欄位
function patchModuleCard(module) {
  const card = document.querySelector(`.module-card[data-module-id="${module.id}"]`);
  if (!card) return;

  const statusEl = card.querySelector('[data-field="status"]');
  if (statusEl) {
    statusEl.textContent = statusLabels[module.status].trim();
    Object.values(statusColors).forEach(c => statusEl.classList.remove(c));
    statusEl.classList.add(statusColors[module.status]);
  }

  const loadEl = card.querySelector('[data-field="load"]');
  if (loadEl) loadEl.textContent = `${module.load}%`;

  const bar = card.querySelector('[data-field="bar"]');
  if (bar) bar.setAttribute('aria-valuenow', module.load);

  const fill = card.querySelector('[data-field="bar-fill"]');
  if (fill) {
    fill.style.width = `${module.load}%`;
    ['bg-success', 'bg-warning', 'bg-danger'].forEach(c => fill.classList.remove(c));
    fill.classList.add(getLoadColor(module.load));
  }

  const set = (field, value) => {
    const el = card.querySelector(`[data-field="${field}"]`);
    if (el) el.textContent = value;
  };
  set('tasks', module.metrics.tasks);
  set('success', module.metrics.success + '%');
  set('avgTime', module.metrics.avgTime);
}

// ==================== 事件處理器 ====================
function updateTimestamp() {
  const el = document.getElementById('last-update');
  if (!el) return;
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  el.textContent = `更新時間：${hh}:${mm}`;
}

function handleModuleClick() {
  const moduleId = this.dataset.moduleId;
  const name = this.querySelector('h3')?.textContent?.trim() || moduleId;
  const cnName = this.querySelector('h3 + p')?.textContent?.trim() || '';

  announceToScreenReader(`已選擇模組：${cnName || name}`);

  if (moduleId === 'aichat') {
    pushActivity(`開啟 ${name}（${cnName}）對話介面`, 'info');
    window.location.href = 'ai-chat.html';
    return;
  }

  // 尚未提供詳情頁：明確回饋，而不是無反應
  pushActivity(`檢視 ${name}（${cnName}）摘要，詳情面板開發中`, 'info');
  const hint = this.querySelector('[data-field="hint"]');
  if (hint) {
    hint.textContent = '詳情面板開發中';
    hint.classList.remove('hidden');
    setTimeout(() => hint.classList.add('hidden'), 2000);
  }
}

// ==================== 活動日誌 ====================
const activityLog = [];
const MAX_ACTIVITY = 8;

function timeLabel(d = new Date()) {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

function pushActivity(message, level = 'info') {
  activityLog.unshift({ message, level, time: timeLabel() });
  if (activityLog.length > MAX_ACTIVITY) activityLog.length = MAX_ACTIVITY;
  renderActivityLog();
}

function renderActivityLog() {
  const container = document.getElementById('activity-log');
  if (!container) return;

  if (activityLog.length === 0) {
    container.innerHTML = '<p class="text-text-secondary text-center">暫無活動記錄</p>';
    return;
  }

  const levelStyles = {
    info: 'bg-primary',
    success: 'bg-success',
    warning: 'bg-warning',
    danger: 'bg-danger'
  };

  container.innerHTML = `
    <ul class="space-y-3">
      ${activityLog.map(item => `
        <li class="flex items-start gap-3 text-sm">
          <span class="mt-1.5 w-2 h-2 rounded-full shrink-0 ${levelStyles[item.level] || 'bg-info'}" aria-hidden="true"></span>
          <span class="text-text leading-snug flex-1">${item.message}</span>
          <time class="text-text-secondary tabular-nums shrink-0">${item.time}</time>
        </li>
      `).join('')}
    </ul>
  `;
}

// ==================== 數據更新 ====================
function simulateRealTimeData() {
  const currentState = dashboardStore.getState();
  const modules = generateModuleData();
  const kpiData = updateKPIData(modules);

  dashboardStore.setState({
    modules,
    kpiData,
    lastUpdate: new Date().toISOString()
  });

  renderKPIs(kpiData);
  renderModules(modules);
}

// ==================== 初始化 ====================
// ==================== 系統狀態條（總司令台） ====================
const CI_CACHE_KEY = 'junAiKey.ci.run';
const CI_CACHE_TTL = 10 * 60 * 1000;

async function initSystemStatus() {
  const set = (id, text, state) => {
    const el = document.getElementById(id);
    if (!el) return null;
    el.textContent = text;
    if (state) el.dataset.state = state;
    return el;
  };
  const online = navigator.onLine;
  set('sys-network', online ? 'online' : 'offline', online ? 'success' : 'warning');

  try {
    const res = await fetch('sw.js', { cache: 'no-store' });
    const m = (await res.text()).match(/CACHE_VERSION\s*=\s*'([^']+)'/);
    if (m) set('sys-version', m[1]);
  } catch (e) { set('sys-version', 'n/a', 'warning'); }

  const applyCi = (run, cached) => {
    const state = run.conclusion || run.status;
    const chip = state === 'success' ? 'success' : (state === 'queued' || state === 'in_progress' || state === 'requested') ? 'pending' : 'failure';
    const el = set('sys-ci', `${state} · ${run.head_sha.slice(0, 7)}`, chip);
    if (el) {
      el.href = run.html_url;
      if (cached) el.title = cached;
    }
  };
  const cached = Storage.get(CI_CACHE_KEY);
  const fresh = cached && cached.run && cached.ts && Date.now() - cached.ts < CI_CACHE_TTL;
  if (fresh) {
    applyCi(cached.run, '來自 10 分鐘內快取（省 GitHub API 額度）');
  } else {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch('https://api.github.com/repos/DingJun1028/JunAiKey-Dashboard/actions/runs?per_page=1', { signal: ctrl.signal });
      clearTimeout(timer);
      const run = (await res.json()).workflow_runs?.[0];
      if (run) {
        applyCi(run, null);
        Storage.set(CI_CACHE_KEY, {
          ts: Date.now(),
          run: { conclusion: run.conclusion, status: run.status, head_sha: run.head_sha, html_url: run.html_url },
        });
      }
    } catch (e) {
      if (cached && cached.run) applyCi(cached.run, '快取（可能已過期）');
      else set('sys-ci', 'n/a', 'failure');
    }
  }
}

async function initializeDashboard() {
  PerformanceMonitor.start('dashboard-init');

  try {
    // 1. 初始化主題（失敗不影響主流程）
    try { ThemeManager.init(); } catch (e) { console.warn('主題初始化失敗', e); }

    // 2. 註冊 Service Worker（非關鍵路徑）
    try { await registerServiceWorker(); } catch (e) { console.warn('SW 註冊失敗', e); }

    // 3. 設定離線監聽
    onOnlineStatusChange((online) => {
      dashboardStore.setState({ isOnline: online });
      pushActivity(online ? '網路連線已恢復' : '網路連線中斷，進入離線模式', online ? 'success' : 'warning');
      announceToScreenReader(online ? '已上線' : '已離線');
      const net = document.getElementById('sys-network');
      if (net) {
        net.textContent = online ? 'online' : 'offline';
        net.dataset.state = online ? 'success' : 'warning';
      }
    });

    // 4. 初始渲染
    simulateRealTimeData();
    pushActivity(`系統初始化完成，已載入 ${dashboardStore.getState().modules.length} 個萬能模組`, 'success');

    // 5. 定時更新：頁籤隱藏時暫停，回到前景立即刷新（省電）
    startAutoRefresh();

    // 6. 綁定深色模式切換
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
      themeToggle.addEventListener('click', () => {
        const newTheme = ThemeManager.toggle();
        announceToScreenReader(`已切換為${newTheme === 'dark' ? '深色' : '淺色'}模式`);
      });
    }

    // 7. 綁定刷新按鈕（含 aria-busy 回饋）
    const refreshBtn = document.getElementById('refresh-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', debounce(() => {
        refreshBtn.setAttribute('aria-busy', 'true');
        simulateRealTimeData();
        pushActivity('手動刷新完成，所有指標已更新');
        announceToScreenReader('數據已刷新');
        setTimeout(() => refreshBtn.removeAttribute('aria-busy'), 400);
      }, 300));
    }

    // 8. 空白鍵快速聚焦搜尋（保留給未來模組搜尋）
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !/input|textarea/i.test(document.activeElement.tagName)) {
        e.preventDefault();
        document.getElementById('module-grid')?.scrollIntoView({ behavior: 'smooth' });
      }
    });

    dashboardStore.setState({ isLoading: false });
    initSystemStatus();
    
    const duration = PerformanceMonitor.end('dashboard-init');
    console.log(`✅ 儀表板初始化完成 (${duration.toFixed(2)}ms)`);

  } catch (error) {
    handleError(error, 'initializeDashboard');
    dashboardStore.setState({ isLoading: false, error: error.message });
  }
}

// ==================== 自動刷新控制 ====================
let refreshTimer = null;

function startAutoRefresh() {
  stopAutoRefresh();
  refreshTimer = setInterval(simulateRealTimeData, 5000);
}

function stopAutoRefresh() {
  if (refreshTimer) clearInterval(refreshTimer);
  refreshTimer = null;
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopAutoRefresh();
  } else {
    simulateRealTimeData();
    startAutoRefresh();
  }
});

// ==================== 啟動應用 ====================
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeDashboard);
} else {
  initializeDashboard();
}

// 輸出供其他模組使用
export { simulateRealTimeData, renderKPIs, renderModules };
