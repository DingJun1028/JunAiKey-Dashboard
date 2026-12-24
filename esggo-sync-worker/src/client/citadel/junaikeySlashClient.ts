import { API_BASE, computeLevelInfo, resolveWorldview, type RpgAppState } from '../rpgStore';

export interface JunAiKeyDiagnosticResult {
  readonly ok: boolean;
  readonly mode: 'cloud-worker' | 'local-kernel';
  readonly summaryText: string;
}

const JUNAIKEY_12_MODULES = [
  '1. OmniKey 真理記憶庫',
  '2. Superpowers 7 階段導航',
  '3. 5T 可信賴稽核閘門',
  '4. 3×5 戰術任務矩陣',
  '5. 124 張 OmniCard_TCG 圖鑑',
  '6. 8 件現實化神器武裝',
  '7. 4 大神域被動放置',
  '8. 英雄星盤與血誓同盟',
  '9. OmniNote 第二大腦編譯',
  '10. 熵減煉金術與代理分身',
  '11. IndexedDB Outbox 離線佇列',
  '12. Cloudflare Workers AI 精靈腦',
] as const;

export async function runJunAiKeySlashCommand(
  rawCmd: string,
  state: RpgAppState
): Promise<JunAiKeyDiagnosticResult> {
  const arg = rawCmd.replace(/^\/junaikey\s*/i, '').trim().toLowerCase();
  const token =
    typeof localStorage !== 'undefined'
      ? localStorage.getItem('esggo_auth_token') || localStorage.getItem('supabase_access_token')
      : null;

  let cloudStatus = '本地離線核心（未登入雲端 JWT）';
  let mode: 'cloud-worker' | 'local-kernel' = 'local-kernel';

  if (token) {
    try {
      const res = await fetch(`${API_BASE}/api/junaikey/health`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        mode = 'cloud-worker';
        cloudStatus = 'Cloudflare Edge Worker 在線已連線';
      } else {
        cloudStatus = `Worker 回應狀態 ${res.status}（已切換本地安全降級）`;
      }
    } catch {
      cloudStatus = 'Edge Worker 連線逾時（已自動降級本地內核）';
    }
  }

  const pendingQuests = state.quests.filter((q) => q.status === 'active').length;
  const levelInfo = computeLevelInfo(state.xp, resolveWorldview(state));
  const ownedCards = Object.values(state.collection ?? {}).filter((n) => n > 0).length;
  const header =
    arg === 'doctor'
      ? '🔑 JunAikey 萬能元鑰 · 系統健康診斷 (/junaikey doctor)'
      : '🔑 JunAikey 萬能元鑰 · 全系統覺醒狀態 (/junaikey)';

  const lines = [
    header,
    `• 執行後端：${cloudStatus}`,
    `• 冒險者狀態：Lv.${levelInfo.level}｜XP ${state.xp}｜待辦任務 ${pendingQuests}｜已收錄卡牌 ${ownedCards}/124`,
    `• 5T 協定狀態：Truth / Goodness / Beauty / Trust / Transferful 全閘門就緒`,
    `• 已掛載 12 大模組：`,
    ...JUNAIKEY_12_MODULES.slice(0, arg === 'modules' ? 12 : 6).map((m) => `  - ${m}`),
    arg === 'modules' ? '' : '  - （輸入 `/junaikey modules` 可展開全部 12 模組）',
  ].filter(Boolean);

  return {
    ok: true,
    mode,
    summaryText: lines.join('\n'),
  };
}
