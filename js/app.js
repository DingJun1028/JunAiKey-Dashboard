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
      const errorMsgEl = errorState.querySelector('.error-message');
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

function createModuleCard(module) {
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

  return `
    <article class="module-card bg-surface rounded-lg shadow-md p-6 hover:shadow-lg transition-all cursor-pointer transform hover:-translate-y-1" 
             data-module-id="${module.id}"
             tabindex="0"
             role="button"
             aria-label="${module.name} - ${module.cnName}"
             aria-describedby="module-desc-${module.id}">
      <div class="flex items-center justify-between mb-4">
        <div class="flex items-center gap-3">
          <span class="text-4xl" aria-hidden="true">${module.emoji}</span>
          <div>
            <h3 class="text-lg font-semibold text-text">${module.name}</h3>
            <p class="text-sm text-text-secondary">${module.cnName}</p>
          </div>
        </div>
        <span class="${statusColors[module.status]} text-white text-xs px-2 py-1 rounded-full" role="status">
          ${statusLabels[module.status]}
        </span>
      </div>
      
      <p id="module-desc-${module.id}" class="text-sm text-text-secondary mb-4">${module.desc}</p>
      
      <div class="space-y-2 mb-4">
        ${module.services.map(service => `
          <span class="inline-block bg-bg text-text-secondary text-xs px-2 py-1 rounded mr-2 mb-1">${service}</span>
        `).join('')}
      </div>
      
      <div class="mb-3">
        <div class="flex justify-between text-xs mb-1">
          <span class="text-text-secondary">系統負載</span>
          <span class="text-text">${module.load}%</span>
        </div>
        <div class="w-full bg-bg rounded-full h-2 overflow-hidden" role="progressbar" aria-valuenow="${module.load}" aria-valuemin="0" aria-valuemax="100">
          <div class="h-full rounded-full transition-all duration-500 ${getLoadColor(module.load)}" style="width: ${module.load}%"></div>
        </div>
      </div>
      
      <div class="grid grid-cols-3 gap-2 pt-3 border-t border-border">
        <div class="text-center">
          <p class="text-xs text-text-secondary">任務數</p>
          <p class="text-sm font-semibold text-text">${module.metrics.tasks}</p>
        </div>
        <div class="text-center">
          <p class="text-xs text-text-secondary">成功率</p>
          <p class="text-sm font-semibold text-success">${module.metrics.success}%</p>
        </div>
        <div class="text-center">
          <p class="text-xs text-text-secondary">回應時間</p>
          <p class="text-sm font-semibold text-text">${module.metrics.avgTime}</p>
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

  moduleGrid.innerHTML = modules.map(createModuleCard).join('');
  
  // 綁定事件
  moduleGrid.querySelectorAll('.module-card').forEach(card => {
    card.addEventListener('click', handleModuleClick);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleModuleClick.call(card);
      }
    });
  });
}

// ==================== 事件處理器 ====================
function handleModuleClick() {
  const moduleId = this.dataset.moduleId;
  announceToScreenReader(`已選擇模組：${moduleId}`);
  
  // 這裡可以導向詳細頁面或開啟模態框
  console.log('Module selected:', moduleId);
  
  // 範例：跳轉到 AI Chat
  if (moduleId === 'aichat') {
    window.location.href = 'ai-chat.html';
  }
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
async function initializeDashboard() {
  PerformanceMonitor.start('dashboard-init');

  try {
    // 1. 初始化主題
    ThemeManager.init();

    // 2. 註冊 Service Worker
    await registerServiceWorker();

    // 3. 設定離線監聽
    onOnlineStatusChange((online) => {
      dashboardStore.setState({ isOnline: online });
      announceToScreenReader(online ? '已上線' : '已離線');
    });

    // 4. 初始渲染
    simulateRealTimeData();

    // 5. 設定定時更新（每 5 秒）
    setInterval(simulateRealTimeData, 5000);

    // 6. 綁定深色模式切換
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
      themeToggle.addEventListener('click', () => {
        const newTheme = ThemeManager.toggle();
        announceToScreenReader(`已切換為${newTheme === 'dark' ? '深色' : '淺色'}模式`);
      });
    }

    // 7. 綁定刷新按鈕
    const refreshBtn = document.getElementById('refresh-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', debounce(() => {
        simulateRealTimeData();
        announceToScreenReader('數據已刷新');
      }, 300));
    }

    dashboardStore.setState({ isLoading: false });
    
    const duration = PerformanceMonitor.end('dashboard-init');
    console.log(`✅ 儀表板初始化完成 (${duration.toFixed(2)}ms)`);

  } catch (error) {
    handleError(error, 'initializeDashboard');
    dashboardStore.setState({ isLoading: false, error: error.message });
  }
}

// ==================== 啟動應用 ====================
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeDashboard);
} else {
  initializeDashboard();
}

// 輸出供其他模組使用
export { simulateRealTimeData, renderKPIs, renderModules };
