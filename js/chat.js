// JunAiKey AI Chat — 對話邏輯
// 設計原則：靜態站無法跨源直呼雲端 API（端點不回 ACAO），故支援同源代理；無可用通路時明確告知，不假裝成功。

const CONFIG_KEY = 'junAiKey.chat.config';
const HISTORY_KEY = 'junAiKey.chat.history';
// 早期誤拼的鍵，只用於一次性遷移
const LEGACY_CONFIG_KEY = 'junAiKey.chat.confit';
const LEGACY_HISTORY_KEY = 'junAiKey.chat.histori';
const THEME_KEY = 'theme';

const DEFAULT_CONFIG = {
  base: 'https://cloud.nanomuse.cn/v1',
  model: 'qwen-3.5-397b',
  apiKey: '',
  theme: 'light',
};

let els = {
  messages: document.getElementById('messages'),
  input: document.getElementById('chat-input'),
  send: document.getElementById('send-btn'),
  hint: document.getElementById('chat-hint'),
  modelChip: document.getElementById('model-chip'),
  keyBtn: document.getElementById('key-btn'),
  newChatBtn: document.getElementById('new-chat'),
  themeBtn: document.getElementById('theme-toggle'),
  clearBtn: document.getElementById('dialog-clear'),
  dialog: document.getElementById('key-dialog'),
  baseUrl: document.getElementById('set-endpoint'),
  model: document.getElementById('set-model'),
  apiKey: document.getElementById('set-key'),
  saveBtn: document.getElementById('dialog-save'),
  closeBtn: document.getElementById('dialog-cancel'),
};

let config = loadConfig();
let chatHistory = loadHistory();

function loadConfig() {
  try {
    const stored = localStorage.getItem(CONFIG_KEY) || localStorage.getItem(LEGACY_CONFIG_KEY);
    const raw = JSON.parse(stored || 'null');
    if (raw && typeof raw === 'object') return { ...DEFAULT_CONFIG, ...raw };
  } catch {}
  return { ...DEFAULT_CONFIG };
}

function persistConfig() {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  localStorage.removeItem(LEGACY_CONFIG_KEY);
}

function saveSettings() {
  config.apiKey = els.apiKey.value.trim();
  config.base = els.baseUrl.value.trim() || DEFAULT_CONFIG.base;
  config.model = els.model.value.trim() || DEFAULT_CONFIG.model;
  els.modelChip.textContent = config.model;
  persistConfig();
  closeDialog();
  if (config.apiKey) setHint('設定已儲存，可以開始對話。');
  else setHint(ERR_HINTS.nokey, 'error');
}

function loadHistory() {
  try {
    const stored = localStorage.getItem(HISTORY_KEY) || localStorage.getItem(LEGACY_HISTORY_KEY);
    const raw = JSON.parse(stored || '[]');
    if (Array.isArray(raw)) return raw.filter((m) => m && (m.role === 'user' || m.role === 'assistant'));
  } catch {}
  return [];
}

function saveHistory() {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(chatHistory.slice(-60)));
  localStorage.removeItem(LEGACY_HISTORY_KEY);
}

const IS_LOCAL = /^(localhost|127\.0\.0\.1|::1)$/.test(location.hostname);

function endPoints() {
  const custom = (config.base || DEFAULT_CONFIG.base).replace(/\/+$/, '') + '/chat/completions';
  const proxy = location.origin + '/api/chat/completions';
  const list = [];
  if (IS_LOCAL && /^https?:/.test(location.protocol)) list.push(proxy);
  if (list.indexOf(custom) === -1) list.push(custom);
  return list;
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  if (els.themeBtn) els.themeBtn.textContent = theme === 'dark' ? '⛅' : '🌒';
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function renderMarkdown(src) {
  const blocks = [];
  let s = String(src).replace(/```([a-z0-9+\-]*)\n?([\s\S]*?)```/gi, (m, lang, code) => {
    blocks.push(code.replace(/\n$/, ''));
    return `\u0000${blocks.length - 1}\u0000`;
  });
  s = esc(s);
  s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/^[*-] (.+)$/gm, '• $1');
  s = s.replace(/\n/g, '<br>');
  s = s.replace(/\u0000(\d+)\u0000/g, (m, i) => `<pre><code>${esc(blocks[+i])}</code></pre>`);
  return s;
}

function bubble(role, text) {
  const wrap = document.createElement('div');
  wrap.className = role === 'user' ? 'flex justify-end' : 'flex justify-start';
  const box = document.createElement('div');
  box.className = role === 'user'
    ? 'max-w-[85%] sm:max-w-[75%] bg-primary text-white rounded-lg rounded-br-sm px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm'
    : 'md-body max-w-[85%] sm:max-w-[75%] bg-bg border border-border text-text rounded-lg rounded-bl-sm px-4 py-2.5 text-sm leading-relaxed break-words shadow-sm';
  if (role === 'user') box.textContent = text;
  else box.innerHTML = renderMarkdown(text);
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
}

const ERR_HINTS = {
  nokey: '請先按右上角 ⚙️ 填入 API 金鑰（只存在這台裝置的 localStorage）。',
  cors: '連線失敗：可能是端點沒有開放跨源（CORS），也可能是網路不通。瀏覽器直呼外部端點會被擋；改用同源代理：在 iSH 執行 python3 tools/proxy.py，再開 http://127.0.0.1:8080/ai-chat.html。',
  badkey: '金鑰無效或已過期（401）。按 ⚙️ 重新貼上。',
  ratelimit: '請求太頻繁（429），稍等再試。',
  notfound: '端點不存在（404）：確認端點是否 /chat/completions，代理是否有掛 /api。',
  server: '伺服端錯誤',
  network: '連不到伺服器：檢查網路，或端點設定是否正確。',
};

function explain(status, bodyText) {
  if (status === 401 || status === 403) return 'badkey';
  if (status === 429) return 'ratelimit';
  if (status === 404) return 'notfound';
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
  const userBubble = pushMsg('user', msg);
  els.input.value = '';
  autoGrow();
  els.send.disabled = true;
  els.messages.setAttribute('aria-busy', 'true');
  setHint('思考中…');
  const typing = pushMsg('assistant', '⋯');
  try {
    let res = null, raw = '', lastErr = null;
    for (const url of endPoints()) {
      try {
        const r = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + config.apiKey },
          body: JSON.stringify({ model: config.model, messages: chatHistory.slice(-20), stream: false }),
        });
        raw = await r.text();
        if (url.indexOf('/api/chat/completions') !== -1 && r.status === 404) {
          lastErr = new Error('同源代理不存在（404）：請先啟動 tools/proxy.py');
          continue;
        }
        res = r;
        break;
      } catch (e) {
        lastErr = e;
      }
    }
    if (!res) throw lastErr || new Error('沒有可用的端點');
    let data = null;
    try { data = JSON.parse(raw); } catch {}
    if (!res.ok) {
      const key = explain(res.status);
      const clean = raw && !/^\s*</.test(raw) ? '｜' + raw.trim().replace(/\s+/g, ' ').slice(0, 120) : '';
      const detail = data && data.error ? (data.error.message || data.error.code || '') : clean;
      throw new Error((ERR_HINTS[key] || ERR_HINTS.server) + (detail ? (detail.startsWith('｜') ? detail : '｜' + detail) : ''));
    }
    const reply = (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
    typing.firstChild.innerHTML = renderMarkdown(reply || '（沒有回覆內容）');
    if (reply) {
      chatHistory.push({ role: 'assistant', content: reply });
      saveHistory();
    }
    setHint('');
  } catch (err) {
    typing.remove();
    const net = (err && err.name === 'TypeError') || /fetch failed|ECONNREFUSED|NetworkError|Load failed/i.test(String(err && err.message));
    const why = net ? ERR_HINTS.cors : (err && err.message ? err.message : ERR_HINTS.server);
    setHint(why + '（訊息已放回輸入框，可直接重送）', 'error');
    userBubble?.remove();
    els.input.value = msg;
    autoGrow();
    els.input.focus();
    chatHistory.pop();
    saveHistory();
  } finally {
    els.send.disabled = false;
    els.messages.removeAttribute('aria-busy');
    scrollBottom();
  }
}

function autoGrow() {
  els.input.style.height = 'auto';
  els.input.style.height = Math.min(els.input.scrollHeight, 160) + 'px';
}

function openDialog() {
  els.apiKey.value = config.apiKey;
  els.baseUrl.value = config.base;
  els.model.value = config.model;
  els.dialog.classList.remove('hidden');
  setTimeout(() => els.apiKey.focus(), 50);
}

function closeDialog() {
  els.dialog.classList.add('hidden');
  els.keyBtn?.focus();
}

function boot() {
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
  els.newChatBtn?.addEventListener('click', () => {
    if (chatHistory.length && typeof confirm === 'function' && !confirm('開新對話？目前對話會清除。')) return;
    chatHistory = [];
    saveHistory();
    els.messages.innerHTML = '';
    pushMsg('assistant', '新對話已開始，請輸入訊息。');
    if (config.apiKey) setHint('');
    else setHint(ERR_HINTS.nokey, 'error');
    els.input.focus();
  });
  document.getElementById('dialog-save').addEventListener('click', saveSettings);
  els.clearBtn.addEventListener('click', () => {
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
    applyTheme(config.theme);
  });
  document.querySelectorAll('[data-prompt]').forEach((b) => {
    b.addEventListener('click', () => { els.input.value = b.dataset.prompt || ''; autoGrow(); els.input.focus(); });
  });
  config.theme = localStorage.getItem(THEME_KEY) || config.theme || 'light';
  applyTheme(config.theme);
  els.modelChip.textContent = config.model;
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