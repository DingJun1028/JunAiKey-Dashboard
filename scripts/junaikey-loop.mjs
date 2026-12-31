#!/usr/bin/env node
/**
 * junaikey-loop.mjs — /junaikey -> /junaikey E2E 自主授權完全自動化成長閉環
 *
 * 遵守 JunAiKey v1.3.2 核准邊界與 5T 協議：
 *   - 自主授權範圍：開鑰診斷、本機 7 道 verify:all、Playwright E2E、npm audit、技能自檢、唯讀 smoke:prod、learn.py 誠實記帳
 *   - 紅線禁區（絕不自動執行）：deploy、DB migration、密鑰異動、刪除操作、付款、PR 合併
 */

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has('--dry-run');
const SKIP_PROD = args.has('--skip-prod');
const SKIP_E2E = args.has('--skip-e2e');
const IS_WIN = process.platform === 'win32';
const NPM_CMD = IS_WIN ? 'npm.cmd' : 'npm';
const PYTHON_CMD = IS_WIN ? 'python' : 'python3';
const SKILL_DIR = join(homedir(), '.agents', 'skills', 'junaikey');
const LEARN_PY = join(SKILL_DIR, 'scripts', 'learn.py');
const TEST_LEARN_PY = join(SKILL_DIR, 'scripts', 'test_learn.py');

const steps = [];

function runStep(name, cmd, cmdArgs, options = {}) {
  const start = Date.now();
  process.stdout.write(`\n[JUNAIKEY-LOOP] ▶ ${name}\n`);
  const res = spawnSync(cmd, cmdArgs, {
    stdio: 'inherit',
    shell: IS_WIN && cmd.endsWith('.cmd'),
    cwd: options.cwd ?? process.cwd(),
    env: { ...process.env, ...(options.env ?? {}) },
  });
  const durationMs = Date.now() - start;
  const ok = res.status === 0;
  steps.push({ name, ok, exitCode: res.status ?? 1, durationMs });
  process.stdout.write(`[JUNAIKEY-LOOP] ${ok ? '✓ PASS' : '✗ FAIL'} (${durationMs}ms): ${name}\n`);
  return ok;
}

function checkFilePresence(name, relPath) {
  const start = Date.now();
  const ok = existsSync(join(process.cwd(), relPath));
  const durationMs = Date.now() - start;
  steps.push({ name, ok, exitCode: ok ? 0 : 1, durationMs });
  process.stdout.write(`[JUNAIKEY-LOOP] ${ok ? '✓ PASS' : '✗ FAIL'} (${durationMs}ms): ${name} (${relPath})\n`);
  return ok;
}

function main() {
  process.stdout.write('=== JunAiKey -> E2E 自主授權完全自動化成長閉環 ===\n');
  process.stdout.write(`模式: ${DRY_RUN ? 'DRY-RUN（不寫入 learn.jsonl）' : 'FULL-CLOSED-LOOP'} | 平台: ${process.platform}\n`);
  process.stdout.write('核准邊界: 僅執行本機建置/測試/E2E/唯讀稽核/記帳；deploy/migration/secrets/PR 合併維持人工核准\n');

  // Stage 1: 開鑰召回與環境健檢（Windows 專屬腳本於 Linux/macOS 自動略過）
  let doctorOk = true;
  if (IS_WIN) {
    doctorOk = runStep('Stage 1 · 開鑰健檢 (junaikey:doctor)', NPM_CMD, ['run', 'junaikey:doctor']);
  } else {
    process.stdout.write('\n[JUNAIKEY-LOOP] ↷ SKIP: Stage 1 · junaikey:doctor（Windows Git Bash 專屬）\n');
  }

  // Stage 2: 6 道實效 verify:all 品質閘門（不覆蓋 schemas/baseline.schema.json）
  const verifyOk = runStep('Stage 2 · 本機 6 道實效閘門 (verify:all)', NPM_CMD, ['run', 'verify:all']);

  // Stage 3: Playwright E2E 實測（支援 --skip-e2e 快速無頭巡檢）
  let e2eOk = true;
  if (!SKIP_E2E) {
    e2eOk = runStep('Stage 3 · Playwright E2E 實測 (test:e2e)', NPM_CMD, ['run', 'test:e2e'], {
      env: {
        E2E_BASE_URL:
          process.env.E2E_BASE_URL ?? 'https://omniesggo-sync-worker.dingjunhong1028.workers.dev',
      },
    });
  } else {
    process.stdout.write('\n[JUNAIKEY-LOOP] ↷ SKIP: Stage 3 · Playwright E2E（已指定 --skip-e2e）\n');
  }

  // Stage 4: 安全依賴稽核 + 主動學習與跨面資產觸及檢查 + 技能自檢
  const auditOk = runStep('Stage 4a · 依賴安全稽核 (npm audit)', NPM_CMD, [
    '--prefix',
    'esggo-sync-worker',
    'audit',
    '--audit-level=high',
  ]);
  const protocolOk = checkFilePresence('Stage 4b · 主動學習協議', 'docs/ACTIVE_LEARNING_PROTOCOL.md');
  const methodsOk = checkFilePresence('Stage 4c · 方法庫模板', 'docs/memory/METHODS.md');
  const mangaOk = checkFilePresence('Stage 4d · OmniManga 萬能漫畫頁面', 'frontend/omnimanga.html');

  let skillTestOk = true;
  if (existsSync(TEST_LEARN_PY)) {
    skillTestOk = runStep('Stage 4e · 學習迴路單元自檢 (test_learn.py)', PYTHON_CMD, [TEST_LEARN_PY]);
  }

  // Stage 5: 線上 Worker 唯讀冒煙檢查
  let prodOk = true;
  if (!SKIP_PROD) {
    prodOk = runStep('Stage 5 · 線上 Worker 唯讀冒煙 (smoke:prod)', NPM_CMD, ['run', 'smoke:prod']);
  }

  const allPassed = doctorOk && verifyOk && e2eOk && auditOk && protocolOk && methodsOk && mangaOk && skillTestOk && prodOk;
  const passedCount = steps.filter((s) => s.ok).length;
  const outcome = allPassed ? 'success' : passedCount > 0 ? 'partial' : 'fail';

  // Stage 6: 誠實成長記帳 (learn.py)
  if (!DRY_RUN && existsSync(LEARN_PY)) {
    const summaryNote = `Closed-loop ${passedCount}/${steps.length} passed (doctor=${doctorOk}, verify=${verifyOk}, e2e=${e2eOk}, audit=${auditOk}, reach=${protocolOk && methodsOk && mangaOk}, skill=${skillTestOk}, prod=${prodOk})`;
    runStep('Stage 6a · 成長迴路誠實記帳 (learn.py record)', PYTHON_CMD, [
      LEARN_PY,
      'record',
      '--skill',
      'junaikey-omnicore-fusion',
      '--combo',
      'junaikey->doctor->verify:all->e2e->audit->reach->learn',
      '--outcome',
      outcome,
      '--note',
      summaryNote,
    ]);
    runStep('Stage 6b · 檢視最新熟練度 (learn.py stats)', PYTHON_CMD, [LEARN_PY, 'stats']);
  }

  process.stdout.write('\n=== 閉環總結 ===\n');
  for (const s of steps) {
    process.stdout.write(`- ${s.ok ? 'PASS' : 'FAIL'} | ${s.name} (${s.durationMs}ms)\n`);
  }
  const finalPassedCount = steps.filter((s) => s.ok).length;
  process.stdout.write(`總結果: ${finalPassedCount}/${steps.length} 通過 (outcome=${outcome})\n`);

  process.exit(allPassed ? 0 : 1);
}

main();
