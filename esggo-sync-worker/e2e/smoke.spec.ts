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

test('sprite think endpoint requires auth', async ({ request }) => {
  const res = await request.post('/api/sprite/think', {
    data: { prompt: 'ping', valence: 0 },
  });
  expect(res.status()).toBe(401);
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
      await page.goto(`${baseUrl}/index.html`, { waitUntil: 'networkidle' });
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
      await page.goto(`${baseUrl}/index.html`, { waitUntil: 'networkidle' });
      await page.waitForSelector('.citadel-bottom-nav button', { timeout: 10000 });

      // Close onboarding comic modal if open
      const closeOnboardingBtn = page.locator('dialog [aria-label*="關閉"], [role="dialog"] button:has-text("✕")').first();
      if (await closeOnboardingBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
        await closeOnboardingBtn.click();
      }

      // Verify 9 bottom-nav buttons exist and strictly one page per tab (no duplicate side panel)
      await expect(page.locator('.citadel-bottom-nav button')).toHaveCount(9);
      await expect(page.locator('.citadel-side-outer')).toHaveCount(0);

      // Click centered 5th OmniGennie button
      const gennieBtn = page.locator('.citadel-bottom-nav button[aria-label="萬能精靈"]');
      await expect(gennieBtn).toBeVisible();
      await gennieBtn.click();

      // Verify OmniGennie AI Chatroom opens in the main frame
      await expect(page.getByText('萬能精靈 AI 聊天室').first()).toBeVisible({ timeout: 8000 });

      // Click quick-prompt chip and verify reply + 4 action buttons render
      await page.getByRole('button', { name: /最佳策略/ }).first().click();
      const chatLog = page.getByRole('log', { name: 'OmniGennie Chat Messages' });
      await expect(chatLog.getByText('複製')).toBeVisible({ timeout: 8000 });
      await expect(chatLog.getByText('轉任務')).toBeVisible();
      await expect(chatLog.getByText('存智庫')).toBeVisible();
      await expect(chatLog.getByText('銘刻')).toBeVisible();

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

    // 2. Collapse all feature cards & expand all feature cards
    const collapseAllBtn = page.getByRole('button', { name: '全部收合' });
    await expect(collapseAllBtn).toBeVisible();
    await collapseAllBtn.click();
    await expect(page.locator('.citadel-deck-card button[aria-expanded="false"]').first()).toBeVisible();

    await page.getByRole('button', { name: '全部展開' }).click();
    await expect(page.locator('.citadel-deck-card button[aria-expanded="true"]').first()).toBeVisible();

    // 3. Open Command Palette with Ctrl+K and filter currency command
    await page.keyboard.press('Control+k');
    const cmdDialog = page.getByRole('dialog');
    await expect(cmdDialog).toBeVisible({ timeout: 5000 });
    await cmdDialog.locator('input').fill('貨幣');
    await expect(cmdDialog.getByText('收合 / 展開：8 大貨幣狀態列')).toBeVisible();
    await page.keyboard.press('Escape');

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
