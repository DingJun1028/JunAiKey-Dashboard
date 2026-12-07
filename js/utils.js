/**
 * JunAiKey Dashboard - 核心工具模組
 * 遵循 ES6+ 最佳實踐：模組化、純函數、錯誤處理
 */

// ==================== 主題管理 ====================
export const ThemeManager = {
  init() {
    const savedTheme = localStorage.getItem('theme') || 
      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    this.setTheme(savedTheme);
    this.setupListener();
  },

  setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  },

  toggle() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    this.setTheme(next);
    return next;
  },

  setupListener() {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!localStorage.getItem('theme')) {
        this.setTheme(e.matches ? 'dark' : 'light');
      }
    });
  }
};

// ==================== 狀態管理 ====================
export class Store {
  constructor(initialState = {}) {
    this.state = initialState;
    this.listeners = new Set();
  }

  getState() {
    return { ...this.state };
  }

  setState(newState) {
    this.state = { ...this.state, ...newState };
    this.notify();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    this.listeners.forEach(listener => listener(this.state));
  }
}

// ==================== HTTP 請求封装 ====================
export async function apiRequest(endpoint, options = {}) {
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  };

  try {
    const response = await fetch(endpoint, { ...defaultOptions, ...options });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return await response.json();
    }

    return await response.text();
  } catch (error) {
    console.error(`API Request failed: ${endpoint}`, error);
    throw error;
  }
}

// ==================== 本地儲存封装 ====================
export const Storage = {
  get(key, defaultValue = null) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.error(`Storage.get error: ${key}`, error);
      return defaultValue;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Storage.set error: ${key}`, error);
      return false;
    }
  },

  remove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error(`Storage.remove error: ${key}`, error);
      return false;
    }
  },

  clear() {
    try {
      localStorage.clear();
      return true;
    } catch (error) {
      console.error('Storage.clear error', error);
      return false;
    }
  }
};

// ==================== 防抖與節流 ====================
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

export function throttle(func, limit) {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

// ==================== 日期格式化工具 ====================
export function formatDate(date, locale = 'zh-TW') {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(date));
}

export function formatRelativeTime(date, locale = 'zh-TW') {
  const now = new Date();
  const diff = now - new Date(date);
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}天前`;
  if (hours > 0) return `${hours}小時前`;
  if (minutes > 0) return `${minutes}分鐘前`;
  return '剛剛';
}

// ==================== 無障礙工具 ====================
export function announceToScreenReader(message) {
  const announcement = document.createElement('div');
  announcement.setAttribute('role', 'status');
  announcement.setAttribute('aria-live', 'polite');
  announcement.setAttribute('aria-atomic', 'true');
  announcement.className = 'sr-only';
  announcement.textContent = message;
  
  document.body.appendChild(announcement);
  
  setTimeout(() => {
    document.body.removeChild(announcement);
  }, 1000);
}

// ==================== 錯誤處理 ====================
export class AppError extends Error {
  constructor(message, code = 'UNKNOWN_ERROR') {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.timestamp = new Date().toISOString();
  }
}

export function handleError(error, context = '') {
  console.error(`[Error${context ? ` in ${context}` : ''}]`, error);
  
  // 生產環境：記錄到日誌服務
  // 開發環境：顯示詳細錯誤訊息
  
  if (error instanceof AppError) {
    // 自定義錯誤處理
  } else {
    // 未預期的錯誤
    console.error('Unexpected error:', error);
  }
}

// ==================== 效能監控 ====================
export const PerformanceMonitor = {
  marks: new Map(),

  start(label) {
    this.marks.set(label, performance.now());
  },

  end(label) {
    const start = this.marks.get(label);
    if (start) {
      const duration = performance.now() - start;
      console.log(`⏱ ${label}: ${duration.toFixed(2)}ms`);
      this.marks.delete(label);
      return duration;
    }
    return null;
  },

  getEntries(type = 'measure') {
    return performance.getEntriesByType(type);
  }
};

// ==================== Service Worker 註冊 ====================
export async function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    try {
      const swUrl = new URL('../sw.js', import.meta.url);
      const registration = await navigator.serviceWorker.register(swUrl, {
        scope: new URL('../', import.meta.url)
      });
      
      if (registration.active) {
        console.log('✅ Service Worker 已啟用');
      }
      
      return registration;
    } catch (error) {
      console.error('❌ Service Worker 註冊失敗:', error);
      return null;
    }
  }
  return null;
}

// ==================== 離線檢測 ====================
export function isOnline() {
  return navigator.onLine;
}

export function onOnlineStatusChange(callback) {
  window.addEventListener('online', () => callback(true));
  window.addEventListener('offline', () => callback(false));
}
