// 儀表板狀態條回歸：假 SW／假 GitHub API，驗證版本、CI、連線三格與輪詢不炸
import { parseHTML } from 'linkedom';
import fs from 'node:fs';

const repo = process.cwd();
const { document, window } = parseHTML(fs.readFileSync(repo + '/index.html', 'utf8'));
globalThis.window = window;
globalThis.document = document;
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
const FAIL = process.env.CASE === 'fail';
globalThis.fetch = FAIL
  ? async () => { throw new Error('network down'); }
  : async (u) => String(u).startsWith('sw.js')
    ? { text: async () => "const CACHE_VERSION = 'abc123';" }
    : { json: async () => ({ workflow_runs: [{ conclusion: 'success', status: 'completed', head_sha: 'deadbeef99', html_url: 'https://example.com/run' }] }) };

let crashed = null;
process.on('uncaughtException', (e) => { crashed = e; });

document.dispatchEvent(new window.Event('DOMContentLoaded'));
await import(repo + '/js/app.js');
await new Promise((r) => setTimeout(r, 400));
await new Promise((r) => setTimeout(r, 1200)); // 跨過輪詢 tick，抓作用域炸彈
const txt = (id) => (document.getElementById(id) || {}).textContent;
const pass = FAIL
  ? txt('sys-version') === 'n/a' && txt('sys-ci') === 'n/a' && txt('sys-network') === 'online' && !crashed
  : txt('sys-version') === 'abc123' && String(txt('sys-ci')).includes('success') && txt('sys-network') === 'online' && !crashed;
console.log(`${pass ? 'PASS' : 'FAIL'} — version=${txt('sys-version')} ci=${txt('sys-ci')} net=${txt('sys-network')} crashed=${crashed ? crashed.message : 'no'}`);
process.exit(pass ? 0 : 1);
