// 對話頁回歸測試：假上游 + linkedom，驗證送出→解析→回覆渲染全鏈
import { parseHTML } from 'linkedom';
import fs from 'node:fs';
import http from 'node:http';

const repo = process.cwd();
const REPLY = 'MOCK_OK 測試回覆';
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
server.close();
const pass = text.includes(REPLY) && hits.direct >= 1;
console.log(`${pass ? 'PASS' : 'FAIL'} — reply=${text.includes(REPLY)} direct=${hits.direct} proxy404=${hits.proxy}`);
process.exit(pass ? 0 : 1);
