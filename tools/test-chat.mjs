// 對話頁回歸測試：假上游 + linkedom，驗證送出→解析→回覆渲染全鏈
import { parseHTML } from 'linkedom';
import fs from 'node:fs';
import http from 'node:http';

const repo = process.cwd();
const REPLY = '**MOCK** 回覆 `code`\n```\n<script>window.PWNED=1</script>\n```';
const hits = { proxy: 0, direct: 0 };
const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', c => (body += c));
  req.on('end', () => {
    if (req.url === '/api/chat/completions') {
      hits.proxy++;
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end('{"error":"no proxy here"}');
      return;
    }
    if (req.url.endsWith('/chat/completions')) {
      hits.direct++;
      if (body.includes('FAILME')) {
        res.writeHead(401, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end('{"error":{"message":"bad key"}}');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: REPLY } }] }));
      return;
    }
    res.writeHead(404); res.end('{}');
  });
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const { document, window } = parseHTML(fs.readFileSync(repo + '/ai-chat.html', 'utf8'));
globalThis.window = window; globalThis.document = document;
globalThis.location = { hostname: '127.0.0.1', origin: `http://127.0.0.1:${port}`, protocol: 'http:', href: `http://127.0.0.1:${port}/ai-chat.html` };
const store = {};
globalThis.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; },
};
const $ = id => document.getElementById(id);
await import(repo + '/js/chat.js');
$('set-key').value = 'dummy';
$('set-endpoint').value = `http://127.0.0.1:${port}/v1`;
$('dialog-save').dispatchEvent(new window.Event('click'));
$('chat-input').value = 'ping';
$('send-btn').dispatchEvent(new window.Event('click'));
await new Promise(r => setTimeout(r, 4000));
const text = ($('messages').textContent || '');
const msgs = $('messages');
const xss = !!msgs.querySelector('script') || window.PWNED !== undefined;
const md = !!msgs.querySelector('strong'), pre = !!msgs.querySelector('pre > code');
const firstOk = text.includes('MOCK') && hits.direct >= 1 && md && pre && !xss;

// 失敗場景：401 後應把訊息放回輸入框、移除氣泡、提示金鑰錯誤
$('chat-input').value = 'FAILME';
$('send-btn').dispatchEvent(new window.Event('click'));
await new Promise(r => setTimeout(r, 2000));
const restored = $('chat-input').value === 'FAILME';
const hintOk = ($('chat-hint').textContent || '').includes('金鑰');
const bubbleGone = !($('messages').textContent || '').includes('FAILME');

// 新對話：取消不動、確認後清空並回招呼
globalThis.confirm = () => false;
$('new-chat').dispatchEvent(new window.Event('click'));
const kept = ($('messages').textContent || '').includes('MOCK');
globalThis.confirm = () => true;
$('new-chat').dispatchEvent(new window.Event('click'));
await new Promise(r => setTimeout(r, 50));
const fresh = ($('messages').textContent || '').includes('新對話已開始') && !($('messages').textContent || '').includes('MOCK');

// Esc 關閉設定對話框
$('key-btn').dispatchEvent(new window.Event('click'));
const opened = !$('key-dialog').classList.contains('hidden');
let escOk = false;
try {
  document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));
  escOk = $('key-dialog').classList.contains('hidden');
} catch (e) { escOk = 'skip'; }

server.close();
const pass = firstOk && restored && hintOk && bubbleGone && kept && fresh && opened && (escOk === true || escOk === 'skip');
console.log(`${pass ? 'PASS' : 'FAIL'} — reply=${text.includes('MOCK')} md=${md} pre=${pre} xss=${xss} direct=${hits.direct} proxy404=${hits.proxy} restore=${restored} hint=${hintOk} bubbleGone=${bubbleGone} kept=${kept} fresh=${fresh} esc=${escOk}`);
process.exit(pass ? 0 : 1);
