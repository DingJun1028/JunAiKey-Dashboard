// 儀表板狀態條回歸：假 SW／假 GitHub API，驗證版本、CI、連線三格與輪詢不炸
import { parseHTML } from 'linkedom';
import fs from 'node:fs';

const repo = process.cwd();
const { document, window } = parseHTML(fs.readFileSync(repo + '/index.html', 'utf8'));
globalThis.window = window;
globalThis.document = document;
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
const CASE = process.env.CASE || 'normal';
const CACHED = { ts: Date.now(), run: { conclusion: 'success', status: 'completed', head_sha: 'cached1234567', html_url: 'https://example.com/cached' } };
globalThis.localStorage = {
  getItem: (k) => (CASE === 'cache' && k === 'junAiKey.ci.run') ? JSON.stringify(CACHED) : null,
  setItem() {}, removeItem() {},
};
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
const FAIL = CASE === 'fail';
let ciCalls = 0;
globalThis.fetch = FAIL
  ? async () => { throw new Error('network down'); }
  : async (u) => {
      if (String(u).startsWith('sw.js')) return { text: async () => "const CACHE_VERSION = 'abc123';" };
      ciCalls++;
      return { json: async () => ({ workflow_runs: [{ conclusion: 'success', status: 'completed', head_sha: 'deadbeef99', html_url: 'https://example.com/run' }] }) };
    };

let crashed = null;
process.on('uncaughtException', (e) => { crashed = e; });

document.dispatchEvent(new window.Event('DOMContentLoaded'));
await import(repo + '/js/app.js');
await new Promise((r) => setTimeout(r, 400));
await new Promise((r) => setTimeout(r, 1200)); // 跨過輪詢 tick，抓作用域炸彈
const txt = (id) => (document.getElementById(id) || {}).textContent;
const common = txt('sys-version') === 'abc123' && txt('sys-network') === 'online' && !crashed;
const pass = FAIL
  ? txt('sys-version') === 'n/a' && txt('sys-ci') === 'n/a' && txt('sys-network') === 'online' && !crashed
  : CASE === 'cache'
    ? common && String(txt('sys-ci')).includes('cached1') && ciCalls === 0
    : common && String(txt('sys-ci')).includes('success') && ciCalls === 1;
console.log(`${pass ? 'PASS' : 'FAIL'} [${CASE}] — version=${txt('sys-version')} ci=${txt('sys-ci')} net=${txt('sys-network')} ciFetches=${ciCalls} crashed=${crashed ? crashed.message : 'no'}`);
process.exit(pass ? 0 : 1);
