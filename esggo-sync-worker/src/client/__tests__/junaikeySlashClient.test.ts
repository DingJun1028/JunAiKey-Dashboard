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
  });
});
