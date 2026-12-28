import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { test, expect } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, '..', '..', 'frontend');

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

async function withFrontendServer<T>(fn: (baseUrl: string) => Promise<T>): Promise<T> {
  const server = http.createServer((req, res) => {
    const reqPath = (req.url ?? '/').split('?')[0]!;
    const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
    const cssOutput = path.resolve(__dirname, '..', 'public', 'output.css');
    const primary = path.join(frontendDir, rel);
    const distFallback = path.join(frontendDir, 'dist', rel);
    const filePath =
      rel === 'css/tailwind.css' && fs.existsSync(cssOutput)
        ? cssOutput
        : primary.startsWith(frontendDir) && fs.existsSync(primary) && !fs.statSync(primary).isDirectory()
          ? primary
          : distFallback.startsWith(frontendDir) && fs.existsSync(distFallback) && !fs.statSync(distFallback).isDirectory()
            ? distFallback
            : null;
    if (!filePath) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  try {
    return await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test('health endpoint responds 200', async ({ request }) => {
  const res = await request.get('/health');
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.ok).toBe(true);
});

test('sync endpoint requires auth', async ({ request }) => {
  const res = await request.post('/api/sync', { data: {} });
  expect(res.status()).toBe(401);
});

test('rpg character endpoint requires auth', async ({ request }) => {
  const res = await request.get('/api/rpg/character');
  expect(res.status()).toBe(401);
});

test('gennie think endpoints require auth', async ({ request }) => {
  const gennieRes = await request.post('/api/gennie/think', {
    data: { prompt: 'ping', valence: 0 },
  });
  expect(gennieRes.status()).toBe(401);

  const gennieStreamRes = await request.post('/api/gennie/think/stream', {
    data: { prompt: 'ping', valence: 0 },
  });
  expect(gennieStreamRes.status()).toBe(401);

  const semanticRes = await request.post('/api/search/semantic', {
    data: { query: '荷米斯星盤' },
  });
  expect(semanticRes.status()).toBe(401);
});

test('saas endpoints respond cleanly', async ({ request }) => {
  const plansRes = await request.get('/api/saas/plans');
  expect(plansRes.status()).toBe(200);
  const plansJson = await plansRes.json();
  expect(plansJson.ok).toBe(true);
  expect(Array.isArray(plansJson.plans)).toBe(true);

  const accRes = await request.get('/api/saas/account');
  expect(accRes.status()).toBe(401);
});

for (const vp of [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 800 },
]) {
  test(`RWD ${vp.name} (${vp.width}x${vp.height}) renders os.html without horizontal overflow`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    const osUrl = pathToFileURL(path.resolve(__dirname, '..', '..', 'frontend', 'os.html')).href;
    await page.goto(osUrl, { waitUntil: 'domcontentloaded' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    const taskbar = page.locator('.taskbar');
    await expect(taskbar).toBeVisible();
    const box = await taskbar.boundingBox();
    expect(box).not.toBeNull();
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(vp.height + 1);
  });

  test(`RWD ${vp.name} (${vp.width}x${vp.height}) renders built OmniCitadel index.html cleanly`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    await withFrontendServer(async (baseUrl) => {
      await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('header, nav', { timeout: 10000 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow).toBe(false);
      if (vp.width < 1024) {
        const bottomNav = page.locator('.citadel-bottom-nav');
        await expect(bottomNav).toBeVisible();
      }
      expect(pageErrors).toEqual([]);
    });
  });
}

for (const vp of [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 800 },
]) {
  test(`OmniGennie 9-tab center & AI Chatroom interactive flow on ${vp.name} (${vp.width}x${vp.height})`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await withFrontendServer(async (baseUrl) => {
      await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.citadel-bottom-nav button', { timeout: 10000 });

      // Close onboarding comic modal if open
      const closeOnboardingBtn = page.locator('dialog [aria-label*="關閉"], [role="dialog"] button:has-text("✕")').first();
      if (await closeOnboardingBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
        await closeOnboardingBtn.click();
      }

      // Verify 9 bottom-nav buttons exist and strictly one page per tab (no duplicate side panel)
      await expect(page.locator('.citadel-bottom-nav button')).toHaveCount(9);
      await expect(page.locator('.citadel-side-outer')).toHaveCount(0);

      // Verify OmniGennie cross-module bridge bar is visible on non-gennie tabs and routes directly into chatroom
      const bridgeBar = page.getByTestId('omnigennie-bridge-bar');
      await expect(bridgeBar).toBeVisible();
      await bridgeBar.getByRole('button').click();

      // Verify OmniGennie AI Chatroom opens in the main frame and auto-submits the contextual prompt
      await expect(page.getByText('萬能精靈 AI 聊天室').first()).toBeVisible({ timeout: 8000 });
      const chatLog = page.getByRole('log', { name: 'OmniGennie Chat Messages' });
      await expect(chatLog.getByText('複製').last()).toBeVisible({ timeout: 8000 });

      // Click /junaikey chip and verify JunAikey 12-module awakening response
      await page.getByRole('button', { name: /\/junaikey/ }).first().click();
      await expect(chatLog.getByText(/JunAikey 萬能元鑰/)).toBeVisible({ timeout: 8000 });

      // Click quick-prompt chip and verify reply + 4 action buttons render
      await page.getByRole('button', { name: /最佳策略/ }).first().click();
      await expect(chatLog.getByText('複製').last()).toBeVisible({ timeout: 8000 });
      await expect(chatLog.getByText('轉任務').last()).toBeVisible();
      await expect(chatLog.getByText('存智庫').last()).toBeVisible();
      await expect(chatLog.getByText('銘刻').last()).toBeVisible();

      // Exercise action button (轉任務) and verify no runtime errors
      await chatLog.getByRole('button', { name: /轉任務/ }).last().click();

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow).toBe(false);
      expect(pageErrors).toEqual([]);
    });
  });
}

test('collapsible currency bar, card collection toggle, and Command Palette persist cleanly', async ({
  page,
}) => {
  const dismissOnboarding = async () => {
    const onboardingDialog = page.getByRole('dialog', { name: '萬能元鑰・新藝術漫畫新手啟程導覽' });
    const appeared = await onboardingDialog
      .waitFor({ state: 'visible', timeout: 2500 })
      .then(() => true)
      .catch(() => false);
    if (appeared) {
      const laterBtn = onboardingDialog.getByRole('button', { name: /稍後再讀|關閉|跳過/ }).first();
      if (await laterBtn.isVisible().catch(() => false)) {
        await laterBtn.click();
      } else {
        await page.keyboard.press('Escape');
      }
      await expect(onboardingDialog).toBeHidden({ timeout: 5000 });
    }
  };

  await withFrontendServer(async (baseUrl) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.citadel-shell')).toBeVisible({ timeout: 15000 });
    await dismissOnboarding();

    // 1. Toggle currency bar collapse and verify reload persistence
    const collapseCurrencyBtn = page.getByRole('button', { name: '收合 8 大貨幣' });
    await expect(collapseCurrencyBtn).toBeVisible();
    await collapseCurrencyBtn.click();
    await expect(page.getByRole('button', { name: '展開 8 大貨幣' })).toBeVisible();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('.citadel-shell')).toBeVisible({ timeout: 15000 });
    await dismissOnboarding();
    await expect(page.getByRole('button', { name: '展開 8 大貨幣' })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: '展開 8 大貨幣' }).click();
    await expect(page.getByRole('button', { name: '收合 8 大貨幣' })).toBeVisible();

    // 2. Collapse all feature cards, verify reload persistence, then expand all
    const collapseAllBtn = page.getByRole('button', { name: '全部收合' });
    await expect(collapseAllBtn).toBeVisible();
    await collapseAllBtn.click();
    await expect(page.locator('.citadel-deck-card button[aria-expanded="false"]').first()).toBeVisible();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('.citadel-shell')).toBeVisible({ timeout: 15000 });
    await dismissOnboarding();
    await expect(page.locator('.citadel-deck-card button[aria-expanded="false"]').first()).toBeVisible({ timeout: 10000 });

    await page.getByRole('button', { name: '全部展開' }).click();
    await expect(page.locator('.citadel-deck-card button[aria-expanded="true"]').first()).toBeVisible();

    // 3. Open Command Palette with Ctrl+K, filter currency command, and execute via Enter
    await page.keyboard.press('Control+k');
    const cmdDialog = page.getByRole('dialog');
    await expect(cmdDialog).toBeVisible({ timeout: 5000 });
    await cmdDialog.locator('input').fill('貨幣');
    await expect(cmdDialog.getByText('收合 / 展開：8 大貨幣狀態列')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: '展開 8 大貨幣' })).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: '展開 8 大貨幣' }).click();

    // 4. Verify unlocked tabs (Star Chart, Settings) render cleanly with zero page errors
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // Star Chart (index 6)
    await page.locator('.citadel-bottom-nav button').nth(6).click();
    await expect(page.locator('.citadel-deck-card').getByText('四大神域英雄星盤')).toBeVisible({ timeout: 8000 });

    // Settings (index 8)
    await page.locator('.citadel-bottom-nav button').nth(8).click();
    await expect(page.locator('.citadel-deck-card').getByText('系統中心與偏好')).toBeVisible({ timeout: 8000 });

    // Locked tab (Quests at Stage 1, index 1) safely opens onboarding without crashing
    await page.locator('.citadel-bottom-nav button').nth(1).click();
    await dismissOnboarding();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    expect(pageErrors).toEqual([]);
  });
});

for (const vp of [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 800 },
]) {
  test(`BattleReportCard modal opens centered and exposes export actions on ${vp.name} (${vp.width}x${vp.height})`, async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await withFrontendServer(async (baseUrl) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('.citadel-shell')).toBeVisible({ timeout: 15000 });

      const onboardingDialog = page.getByRole('dialog', { name: '萬能元鑰・新藝術漫畫新手啟程導覽' });
      if (await onboardingDialog.waitFor({ state: 'visible', timeout: 2000 }).then(() => true).catch(() => false)) {
        await page.keyboard.press('Escape');
        await expect(onboardingDialog).toBeHidden({ timeout: 5000 });
      }

      // Open via Command Palette (Ctrl+K -> 戰報卡 -> Enter)
      await page.keyboard.press('Control+k');
      const cmdDialog = page.getByRole('dialog');
      await expect(cmdDialog).toBeVisible({ timeout: 5000 });
      await cmdDialog.locator('input').fill('戰報卡');
      await expect(cmdDialog.getByText(/新藝術本週成就戰報卡/)).toBeVisible();
      await page.keyboard.press('Enter');

      const reportDialog = page.getByRole('dialog', { name: '新藝術每週成就戰報卡' });
      await expect(reportDialog).toBeVisible({ timeout: 8000 });

      const cardSvg = reportDialog.locator('.tcg-foil-card svg');
      await expect(cardSvg).toBeVisible();
      const cardBox = await cardSvg.boundingBox();
      expect(cardBox).not.toBeNull();
      const cardCenterX = (cardBox?.x ?? 0) + (cardBox?.width ?? 0) / 2;
      expect(Math.abs(cardCenterX - vp.width / 2)).toBeLessThanOrEqual(12);

      const modalCard = reportDialog.locator('> div').first();
      const modalBox = await modalCard.boundingBox();
      expect(modalBox).not.toBeNull();
      const modalCenterY = (modalBox?.y ?? 0) + (modalBox?.height ?? 0) / 2;
      expect(Math.abs(modalCenterY - vp.height / 2)).toBeLessThanOrEqual(20);

      await expect(reportDialog.getByRole('button', { name: /匯出高解析 PNG/ })).toBeVisible();
      await expect(reportDialog.getByRole('button', { name: /下載向量 SVG/ })).toBeVisible();

      await page.keyboard.press('Escape');
      await expect(reportDialog).toBeHidden({ timeout: 5000 });
      expect(pageErrors).toEqual([]);
    });
  });
}

test('OmniNote knowledge clone multi-turn insight loop saves note and bridges to OmniGennie', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await withFrontendServer(async (baseUrl) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.citadel-bottom-nav button', { timeout: 10000 });

    // Unlock all tabs (onboardingCompleted: true) so Chronicle/OmniNote tab is directly accessible
    await page.evaluate(() => {
      const raw = window.localStorage.getItem('omnikey_rpg_app_v4');
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        parsed.onboardingCompleted = true;
        parsed.onboardingStage = 6;
        window.localStorage.setItem('omnikey_rpg_app_v4', JSON.stringify(parsed));
      }
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.citadel-bottom-nav button', { timeout: 10000 });

    // Navigate to Chronicle / Second-Brain tab (index 5) -> OmniNote subtab
    await page.locator('.citadel-bottom-nav button').nth(5).click();
    await page.locator('button[title="萬能筆記 OmniNote 第二大腦"]').click();

    const clonePanel = page.getByTestId('knowledge-clone-panel');
    await expect(clonePanel).toBeVisible({ timeout: 8000 });

    // Select multi-facet avatar (架構總師) + secondary review (5T 審計官) and query knowledge clone
    await page.getByTestId('knowledge-avatar-architect').click();
    await page.getByTestId('knowledge-secondary-avatar').selectOption('auditor');
    await page.getByTestId('knowledge-clone-input').fill('第二大腦與系統架構重點');
    await page.getByTestId('knowledge-clone-submit').click();
    await expect(page.getByTestId('knowledge-clone-answer')).toBeVisible({ timeout: 8000 });
    await expect(page.getByTestId('knowledge-clone-answer')).toContainText('【架構總師】');
    await expect(page.getByTestId('knowledge-clone-review-note')).toContainText('5T 審計官');

    // Exercise follow-up chip to verify multi-turn context increments to 2 turns
    await page.getByRole('button', { name: /拆解成 3 個可執行步驟/ }).click();
    await expect(page.getByText(/清除脈絡（2 輪）/)).toBeVisible({ timeout: 8000 });

    // Save insight back into OmniNote
    await page.getByTestId('knowledge-clone-save-note').click();

    // Verify batch vector sync button is rendered
    await expect(page.getByTestId('sync-omninotes-vector-btn')).toBeVisible();

    // Bridge insight directly into OmniGennie AI Chatroom
    await page.getByTestId('knowledge-clone-to-gennie').click();
    await expect(page.getByText('萬能精靈 AI 聊天室').first()).toBeVisible({ timeout: 8000 });

    // Switch back to OmniNote and verify multi-turn memory persisted across tab switches
    await page.locator('.citadel-bottom-nav button').nth(5).click();
    await page.locator('button[title="萬能筆記 OmniNote 第二大腦"]').click();
    await expect(page.getByText(/清除脈絡（2 輪）/)).toBeVisible({ timeout: 5000 });

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    expect(pageErrors).toEqual([]);
  });
});

test('Service Worker caches os.html and serves it while offline', async ({ context, page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await withFrontendServer(async (baseUrl) => {
    await page.goto(`${baseUrl}/os.html`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.taskbar')).toBeVisible({ timeout: 10000 });

    const swReady = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg.active);
    });
    expect(swReady).toBe(true);

    // Reload once so the active SW controls this client before going offline
    await page.reload({ waitUntil: 'domcontentloaded' });
    await context.setOffline(true);
    try {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.locator('.taskbar')).toBeVisible({ timeout: 10000 });
    } finally {
      await context.setOffline(false);
    }
    expect(pageErrors).toEqual([]);
  });
});

test('OmniManga broadcasts manga_progress across tabs to SyncWorkbench', async ({ context, page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await withFrontendServer(async (baseUrl) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/index.html?mode=workbench`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('萬能精靈 RPG 橋接')).toBeVisible({ timeout: 10000 });

    const mangaPage = await context.newPage();
    try {
      await mangaPage.goto(`${baseUrl}/omnimanga.html`, { waitUntil: 'domcontentloaded' });
      await mangaPage.waitForSelector('#nextBtn', { timeout: 10000 });
      // Press '2' shortcut to jump directly to chapter 2 and broadcast manga_progress
      await mangaPage.keyboard.press('2');
      await expect(page.getByText(/📖 2\/\d+/)).toBeVisible({ timeout: 8000 });
    } finally {
      await mangaPage.close();
    }
    expect(pageErrors).toEqual([]);
  });
});

test('V3 dual-theme toggle persists and StarlightSummonGate keeps dark cosmic gradient', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await withFrontendServer(async (baseUrl) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
    const shell = page.locator('.citadel-shell');
    await expect(shell).toBeVisible({ timeout: 15000 });
    await expect(shell).toHaveAttribute('data-theme', 'v3-light');

    // Close onboarding comic modal if open
    const closeOnboardingBtn = page.locator('[role="dialog"] button:has-text("✕"), [role="dialog"] button:has-text("稍後")').first();
    if (await closeOnboardingBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await closeOnboardingBtn.click();
    }

    // Toggle to V1 dark mode and verify reload persistence
    await page.getByRole('button', { name: '切換至 V1 深色夜幕模式' }).click();
    await expect(shell).toHaveAttribute('data-theme', 'v1-dark');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(shell).toHaveAttribute('data-theme', 'v1-dark', { timeout: 15000 });

    // Close onboarding modal again if shown after reload, then switch back to V3 light
    if (await closeOnboardingBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
      await closeOnboardingBtn.click();
    }
    await page.getByRole('button', { name: '切換至 V3 暖象牙羊皮紙模式' }).click();
    await expect(shell).toHaveAttribute('data-theme', 'v3-light');

    // Open 聖典寶庫 -> 124 codex and verify StarlightSummonGate keeps its dark gradient
    await page.locator('.citadel-bottom-nav button').nth(7).click();
    await page.getByRole('button', { name: /124/ }).first().click();
    const starlightPanel = page.locator('.citadel-panel.citadel-panel-dark').first();
    await expect(starlightPanel).toBeVisible({ timeout: 10000 });
    const bgImage = await starlightPanel.evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(bgImage).toContain('linear-gradient');

    expect(pageErrors).toEqual([]);
  });
});
