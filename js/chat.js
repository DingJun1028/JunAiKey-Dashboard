// JunAiKey AI Chat — 對話邏輯
// 設計原則：靜態站無法跨源直呼雲端 API（端點不回 ACAO），故支援同源代理；無可用通路時明確告知，不假裝成功。

const CONFIG_KEY = 'junAiKey.chat.confit';
const HISTORY_KEY = 'junAiKey.chat.histori';
const THEME_KEY = 'theme';

const DEFAULT_CONFIG = {
  base: 'https://cloud.nanomuse.cn/v1',
  model: 'qwen-3.5-397b',
  apiKey: '',
  sameOrigin: false,
};

let els = {
  messages: document.getElementById('messages'),
  input: document.getElementById('chat-input'),
  send: document.getElementById('send-btn'),
  hint: document.getElementById('chat-hint'),
  modelChip: document.getElementById('model-chip'),
  keyBtn: document.getElementById('key-btn'),
  themeBtn: document.getElementById('theme-toggle'),
  clearBtn: document.getElementById('dialog-clear'),
  dialog: document.getElementById('key-dialog'),
  fBase: document.getElementById('set-endpoint'),
  fModel: document.getElementById('set-model'),
  fKey: document.getElementById('set-key'),
  fSame: document.getElementById('cfg-same'),
  saveBtn: document.getElementById('dialog-save'),
  closeBtn: document.getElementById('dialog-cancel'),
};

let config = loadConfig();
let chatHistory = loadHistory();

function loadConfig() {
  try {
    const raw = JSON.parse(localStorage.getItem(CONFIG_KEY) || 'null');
    if (raw && typeof raw === 'object') return { ...DEFAULT_CONFIG, ...raw };
  } catch {}
  const cfg = { ...DEFAULT_CONFIG };
  // 以 127.0.0.1 / localhost 開啟時，自動走同源代理
  if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) cfg.sameOrigin = true;
  return cfg;
}

function saveConfig() {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

function loadHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    if (Array.isArray(raw)) return raw.filter((m) => m && (m.role === 'user' || m.role === 'assistant'));
  } catch {}
  return [];
}

function saveHistory() {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(chatHistory.slice(-60)));
}

function endPoint() {
  const base = config.sameOrigin ? '/api/v1' : config.base.replace(/\/+$/, '');
  return base + '/chat/completions';
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  if (els.themeBtn) els.themeBtn.textContent = theme === 'dark' ? '⛅' : '🌒';
}function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function bubble(role, text) {
  const wrap = document.createElement('div');
  wrap.className = role === 'user' ? 'flex justify-end' : 'flex justify-start';
  const box = document.createElement('div');
  box.className = role === 'user'
    ? 'max-w-[85%] sm:max-w-[75%] bg-primary text-white rounded-lg rounded-br-sm px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm'
    : 'max-w-[85%] sm:max-w-[75%] bg-bg border border-border text-text rounded-lg rounded-bl-sm px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm';
  box.textContent = text;
  wrap.appendChild(box);
  return { wrap, box };
}

function pushMsg(role, text) {
  const { wrap } = bubble(role, text);
  els.messages.appendChild(wrap);
  scrollBottom();
  return wrap;
}

function scrollBottom() {
  els.messages.scrollTop = els.messages.scrollHeight;
}

function setHint(msg, kind) {
  if (!els.hint) return;
  els.hint.textContent = msg || '';
  els.hint.className = 'text-[11px] mt-2 ' + (kind === 'error' ? 'text-danger' : 'text-text-secondary');
}const ERR_HINTS = {
  nokey: '請先按右上角 🔑 填入 API 金鑰（只存在這台裝置的 localStorage）。',
  cors: '這個端點沒有開放跨源（CORS），瀏覽器直接呼叫會被擋。請改用同源代理：在 iSH 執行 python3 tools/proxy.py，再開 http://127.0.0.1:8080/ai-chat.html。',
  badkey: '金鑰無效或已過期（401）。按 🔑 重新貼上。',
  ratelimit: '請求太頻繁（429），稍等再試。',
  network: '連不到伺服器：檢查網路，或端點設定是否正確。',
};

function explain(status, bodyText) {
  if (status === 401 || status === 403) return 'badkey';
  if (status === 429) return 'ratelimit';
  if (status >= 500) return 'network';
  if (!status) return 'network';
  return 'server';
}

async function send(text) {
  const msg = text.trim();
  if (!msg || els.send.disabled) return;
  if (!config.apiKey) {
    setHint(ERR_HINTS.nokey, 'error');
    openDialog();
    return;
  }
  chatHistory.push({ role: 'user', content: msg });
  saveHistory();
  pushMsg('user', msg);
  els.input.value = '';
  autoGrow();
  els.send.disabled = true;
  setHint('思考中…');
  const typing = pushMsg('assistant', '⋯');
  try {
    const res = await fetch(endPoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + config.apiKey },
      body: JSON.stringify({ model: config.model, messages: chatHistory.slice(-20), stream: false }),
    });
    const raw = await res.text();
    let data = null;
    try { data = JSON.parse(raw); } catch {}
    if (!res.ok) {
      const key = explain(res.status);
      const detail = data && data.error ? (data.error.message || data.error.code || '') : raw.slice(0, 120);
      throw new Error((ERR_HINTS[key] || '伺服端錯誤') + (detail ? '｜' + detail : ''));
    }
    const reply = (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
    typing.firstChild.textContent = reply || '（沒有回覆內容）';
    if (reply) {
      chatHistory.push({ role: 'assistant', content: reply });
      saveHistory();
    }
    setHint('');
  } catch (err) {
    typing.remove();
    const isTypeError = err && err.name === 'TypeError';
    setHint(isTypeError ? ERR_HINTS.cors : (err && err.message ? err.message : String(err)), 'error');
    chatHistory.pop();
    saveHistory();
  } finally {
    els.send.disabled = false;
    scrollBottom();
  }
}

function autoGrow() {
  els.input.style.height = 'auto';
  els.input.style.height = Math.min(els.input.scrollHeight, 160) + 'px';
}

function openDialog() {
  els.apiKey.value = config.apiKey;
  els.baseUrl.value = config.baseUrl;
  els.model.value = config.model;
  els.dialog.classList.remove('hidden');
  setTimeout(() => els.apiKey.focus(), 50);
}

function closeDialog() {
  els.dialog.classList.add('hidden');
}

function boot() {
  els = {
    messages: document.getElementById('messages'),
    input: document.getElementById('chat-input'),
    send: document.getElementById('send-btn'),
    hint: document.getElementById('chat-hint'),
    dialog: document.getElementById('key-dialog'),
    apiKey: document.getElementById('set-key'),
    baseUrl: document.getElementById('set-endpoint'),
    model: document.getElementById('set-model'),
    clear: document.getElementById('dialog-clear'),
  };
  if (!els.messages) return;
  els.messages.innerHTML = '';
  chatHistory.forEach((m) => pushMsg(m.role, m.content));
  if (!chatHistory.length) pushWelcome();
  scrollBottom();

  els.send.addEventListener('click', () => send(els.input.value));
  els.input.addEventListener('input', autoGrow);
  els.input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(els.input.value); }
  });
  document.getElementById('key-btn').addEventListener('click', openDialog);
  document.getElementById('dialog-cancel').addEventListener('click', closeDialog);
  document.getElementById('dialog-save').addEventListener('click', saveConfig);
  els.clear.addEventListener('click', () => {
    if (!confirm('清除本機對話紀錄？')) return;
    chatHistory = [];
    saveHistory();
    els.messages.innerHTML = '';
    pushWelcome();
    setHint('已清除');
  });
  document.getElementById('theme-toggle').addEventListener('click', () => {
    config.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, config.theme); } catch {}
    applyTheme();
  });
  document.querySelectorAll('[data-prompt]').forEach((b) => {
    b.addEventListener('click', () => { els.input.value = b.dataset.prompt || ''; autoGrow(); els.input.focus(); });
  });
  if (!config.apiKey) setHint(ERR_HINTS.nokey, 'error');
  autoGrow();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register(new URL('../sw.js', import.meta.url), {
      scope: new URL('../', import.meta.url),
    }).catch(() => {});
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();function pushWelcome() {
  if (els.messages.children.length) return;
  pushMsg('assistant', '你好，這裡是 JunAiKey 對話測試頁。送出訊息會直接打到你設定的端點；金鑰只留在本機瀏覽器。');
}