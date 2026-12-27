import { describe, expect, it } from 'vitest';
import { runJunAiKeySlashCommand } from '../citadel/junaikeySlashClient';
import { createInitialRpgState } from '../rpgStore';

describe('junaikeySlashClient', () => {
  it('handles /junaikey, doctor, modules, cost, flow, and help cleanly offline', async () => {
    const state = createInitialRpgState();

    const base = await runJunAiKeySlashCommand('/junaikey', state);
    expect(base.ok).toBe(true);
    expect(base.mode).toBe('local-kernel');
    expect(base.summaryText).toContain('全系統覺醒狀態');

    const doctor = await runJunAiKeySlashCommand('/junaikey doctor', state);
    expect(doctor.summaryText).toContain('系統健康診斷');

    const modules = await runJunAiKeySlashCommand('/junaikey modules', state);
    expect(modules.summaryText).toContain('12. Cloudflare Workers AI 精靈腦');

    const cost = await runJunAiKeySlashCommand('/junaikey cost', state);
    expect(cost.summaryText).toContain('免費層成本護欄');

    const flow = await runJunAiKeySlashCommand('/junaikey flow 強化安全閘門', state);
    expect(flow.summaryText).toContain('強化安全閘門');
    expect(flow.summaryText).toContain('finish5t');

    const help = await runJunAiKeySlashCommand('/junaikey help', state);
    expect(help.summaryText).toContain('/junaikey flow <目標>');
    expect(help.summaryText).toContain('/junaikey locks');
    expect(help.summaryText).toContain('/junaikey audit');

    const locks = await runJunAiKeySlashCommand('/junaikey locks', state);
    expect(locks.ok).toBe(true);
    expect(locks.summaryText).toContain('七道鎖即時巡檢');

    const audit = await runJunAiKeySlashCommand('/junaikey audit', state);
    expect(audit.ok).toBe(true);
    expect(audit.summaryText).toContain('5T 稽核快篩');

    const learn = await runJunAiKeySlashCommand('/junaikey learn', state);
    expect(learn.ok).toBe(true);
    expect(learn.summaryText).toContain('主動學習協議');
    expect(learn.summaryText).toContain('使用 ≥ 5 次');

    const manga = await runJunAiKeySlashCommand('/junaikey manga', state);
    expect(manga.ok).toBe(true);
    expect(manga.summaryText).toContain('omnimanga.html');

    const status = await runJunAiKeySlashCommand('/junaikey status', state);
    expect(status.ok).toBe(true);
    expect(status.summaryText).toContain('跨面總覽');
    expect(status.summaryText).toContain('PR-ONLY');
    expect(help.summaryText).toContain('/junaikey learn');
    expect(help.summaryText).toContain('/junaikey manga');
    expect(help.summaryText).toContain('/junaikey status');
  });

  it('sends valid ModuleIdSchema omni_* IDs on /junaikey flow cloud requests', async () => {
    const state = createInitialRpgState();
    const capturedBodies: Array<Record<string, unknown>> = [];
    const origFetch = globalThis.fetch;
    const origStorage = (globalThis as any).localStorage;
    (globalThis as any).localStorage = {
      getItem: (k: string) => (k === 'esggo_auth_token' ? 'fake-jwt-for-test' : null),
    };
    globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
      if (init?.body) capturedBodies.push(JSON.parse(String(init.body)));
      return { ok: true, status: 200, json: async () => ({ ok: true }) } as Response;
    }) as typeof fetch;

    try {
      const res = await runJunAiKeySlashCommand('/junaikey flow 驗證雲端編排', state);
      expect(res.mode).toBe('cloud-worker');
      expect(capturedBodies[0]?.modules).toEqual(['omni_cognition', 'omni_coord', 'omni_govern']);
    } finally {
      globalThis.fetch = origFetch;
      (globalThis as any).localStorage = origStorage;
    }
  });
});
