import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const candidates = [
  path.join(rootDir, 'secret-vault', 'ENV20230818.env'),
  'C:/Users/dingj/secret-vault/ENV20230818.env',
];

const vaultPath = candidates.find((p) => fs.existsSync(p));
if (!vaultPath) {
  console.error('[sync-env] 找不到 secret-vault/ENV20230818.env');
  process.exit(1);
}

const raw = fs.readFileSync(vaultPath, 'utf8');
const map = new Map();
for (const line of raw.split(/\r?\n/)) {
  const m = line.match(/^([A-Za-z0-9_]+)=(.*)$/);
  if (m) {
    const val = m[2].trim().replace(/^["']|["']$/g, '');
    map.set(m[1], val);
  }
}

const pick = (...keys) => {
  for (const k of keys) {
    const v = map.get(k);
    if (v && !/^(your_|___|\*\*\*|$)/.test(v)) return v;
  }
  return '';
};

const supabaseUrl = pick('SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL') || 'https://achguefnmctyfprajdsl.supabase.co';
const supabaseAnon = pick('SUPABASE_ANON_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY');
const supabaseSvc = pick('SUPABASE_SERVICE_ROLE_KEY');
const cfToken = pick('CLOUDFLARE_API_TOKEN', 'CF_API_TOKEN');

// Write root .env if missing or update keys safely
const rootEnvLines = [
  '# Auto-derived by scripts/sync-env.mjs (do not commit)',
  `SUPABASE_URL=${supabaseUrl}`,
  supabaseAnon ? `SUPABASE_ANON_KEY=${supabaseAnon}` : '# SUPABASE_ANON_KEY=missing',
  supabaseSvc ? `SUPABASE_SERVICE_ROLE_KEY=${supabaseSvc}` : '# SUPABASE_SERVICE_ROLE_KEY=missing',
  cfToken ? `CLOUDFLARE_API_TOKEN=${cfToken}` : '# CLOUDFLARE_API_TOKEN=missing',
  '',
];

const devVarsLines = [
  `SUPABASE_URL=${supabaseUrl}`,
  ...(supabaseAnon ? [`SUPABASE_ANON_KEY=${supabaseAnon}`] : []),
  ...(supabaseSvc ? [`SUPABASE_SERVICE_ROLE_KEY=${supabaseSvc}`] : []),
  '',
];

if (supabaseAnon && supabaseSvc) {
  fs.writeFileSync(path.join(rootDir, '.env'), rootEnvLines.join('\n'), 'utf8');
  fs.writeFileSync(path.join(rootDir, 'esggo-sync-worker', '.dev.vars'), devVarsLines.join('\n'), 'utf8');
  console.log(`[sync-env] ✅ 已從 ${vaultPath} 同步 .env 與 esggo-sync-worker/.dev.vars`);
} else {
  console.log(`[sync-env] ⚠️ 聖櫃 (${vaultPath}) 缺少部分 Supabase 金鑰，保留現有 .env / .dev.vars`);
}

const unrotated = [];
for (const [k, v] of map.entries()) {
  if (/^(your_|___|\*\*\*)$/.test(v)) unrotated.push(k);
}
console.log(`[sync-env] 已設定憑證數: ${map.size - unrotated.length} / 待輪替或佔位符數: ${unrotated.length}`);
