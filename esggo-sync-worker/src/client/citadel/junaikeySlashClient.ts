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

const SUPERPOWERS_7_STAGES = [
  'brainstorming（腦力激盪）',
  'worktrees（工作樹隔離）',
  'plans（規格計畫）',
  'subagent（子代理派工）',
  'tdd（測試驅動）',
  'codereview（程式碼審查）',
  'finish5t（5T 驗證閘門）',
] as const;

function readAuthToken(): string | null {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem('esggo_auth_token') || localStorage.getItem('supabase_access_token');
}

export async function runJunAiKeySlashCommand(
  rawCmd: string,
  state: RpgAppState
): Promise<JunAiKeyDiagnosticResult> {
  const rest = rawCmd.replace(/^\/junaikey\s*/i, '').trim();
  const [subRaw, ...tail] = rest.split(/\s+/);
  const sub = (subRaw || '').toLowerCase();
  const argText = tail.join(' ').trim();
  const token = readAuthToken();

  if (sub === 'help') {
    return {
      ok: true,
      mode: 'local-kernel',
      summaryText: [
        '🔑 JunAikey 萬能元鑰 · 指令手冊',
        '• `/junaikey` — 喚醒全系統狀態與 5T 摘要',
        '• `/junaikey doctor` — 執行 Edge Worker 與本地核心健康診斷',
        '• `/junaikey modules` — 列出全部 12 大模組健康狀態',
        '• `/junaikey cost` — 查看 Workers AI 與 Supabase 免費層配額護欄',
        '• `/junaikey flow <目標>` — 啟動 7 階段 Superpowers 任務流編排',
        '• `/junaikey locks` — 旋開七道鎖並輸出本地狀態即時健檢',
        '• `/junaikey audit` — 執行 5T 稽核快篩（Merkle 真相鎖 / 任務 / 智庫）',
      ].join('\n'),
    };
  }

  if (sub === 'cost') {
    let mode: 'cloud-worker' | 'local-kernel' = 'local-kernel';
    let quotaText =
      'Workers AI 10,000 req/日 · Supabase DB 500 MB · Storage 1,024 MB · Bandwidth 5 GB';
    if (token && typeof fetch === 'function') {
      try {
        const res = await fetch(`${API_BASE}/api/junaikey/cost`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const json = (await res.json()) as {
            limits?: {
              workersAiRequestsPerDay?: number;
              supabaseDbSizeMB?: number;
              supabaseStorageMB?: number;
              supabaseBandwidthGB?: number;
            };
          };
          if (json.limits) {
            mode = 'cloud-worker';
            quotaText = `Workers AI ${json.limits.workersAiRequestsPerDay ?? 10000} req/日 · Supabase DB ${json.limits.supabaseDbSizeMB ?? 500} MB · Storage ${json.limits.supabaseStorageMB ?? 1024} MB · Bandwidth ${json.limits.supabaseBandwidthGB ?? 5} GB`;
          }
        }
      } catch {
        // fallback to local guardrail constants
      }
    }
    return {
      ok: true,
      mode,
      summaryText: [
        '🔑 JunAikey 萬能元鑰 · 免費層成本護欄 (/junaikey cost)',
        `• 配額上限：${quotaText}`,
        '• 節流策略：AI 推理限流 10/min、一般同步 60/min，優先命中本地計算',
      ].join('\n'),
    };
  }

  if (sub === 'flow') {
    const goal = argText || '全系統品質巡檢與今日首要任務推進';
    let mode: 'cloud-worker' | 'local-kernel' = 'local-kernel';
    let flowNote = '本地 7 階段 Superpowers 編排已就緒';
    if (token && typeof fetch === 'function') {
      try {
        const res = await fetch(`${API_BASE}/api/junaikey/flow`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            input: goal,
            modules: ['knowledge', 'tactical', '5t'],
          }),
        });
        if (res.ok) {
          mode = 'cloud-worker';
          flowNote = '已於 Cloudflare Edge Worker 建立可追蹤任務流';
        }
      } catch {
        // fallback to local workflow plan
      }
    }
    return {
      ok: true,
      mode,
      summaryText: [
        `🔑 JunAikey 任務流編排 (/junaikey flow)`,
        `• 目標：${goal}`,
        `• 狀態：${flowNote}`,
        '• 7 階段路徑：',
        ...SUPERPOWERS_7_STAGES.map((s, idx) => `  ${idx + 1}. ${s}`),
      ].join('\n'),
    };
  }

  if (sub === 'locks') {
    const levelInfo = computeLevelInfo(state.xp, resolveWorldview(state));
    const activeQuests = state.quests.filter((q) => q.status === 'active').length;
    const doneQuests = state.quests.filter((q) => q.status === 'done').length;
    const cardsOwned = Object.keys(state.collection ?? {}).length;
    const notesCount = (state.omniNotes ?? []).length;
    const domainsLv = Object.values(state.buildings ?? {}).reduce((a, b) => a + b, 0);
    const latestTruthHash = state.truthLocks[0]?.hash;
    return {
      ok: true,
      mode: 'local-kernel',
      summaryText: [
        '🔑 JunAikey 七道鎖即時巡檢 (/junaikey locks)',
        `1. 知識庫：Lv.${levelInfo.level} · 124 正典圖鑑已收集 ${cardsOwned} 張`,
        `2. 最佳實踐：任務進行中 ${activeQuests} / 已完封 ${doneQuests}`,
        `3. 記憶庫：時空筆記 ${notesCount} 則 · 歷史日誌 ${state.chronicles.length} 筆`,
        `4. 金鑰庫：${token ? '已載入雲端 Bearer JWT（僅檢存在性）' : '純本地安全模式（無明文金鑰曝露）'}`,
        `5. 成長：總 XP ${state.xp} · 連續天數 ${state.streak} 日`,
        `6. 總司令台：四大神域總等級 ${domainsLv} · 12 模組就緒`,
        `7. 萬能筆記：Merkle 錨點 ${latestTruthHash ? latestTruthHash.slice(0, 12) + '…' : '待封印'}`,
      ].join('\n'),
    };
  }

  if (sub === 'audit') {
    const latestTruthHash = state.truthLocks[0]?.hash;
    const hasMerkle = Boolean(latestTruthHash);
    const activeOaths = state.oaths.filter((o) => o.status === 'active').length;
    const activeQuests = state.quests.filter((q) => q.status === 'active').length;
    return {
      ok: true,
      mode: 'local-kernel',
      summaryText: [
        '🔑 JunAikey 5T 稽核快篩 (/junaikey audit)',
        `• 真 (Truth / 可溯源)：${state.chronicles.length} 筆戰報可溯源`,
        `• 善 (Goodness / 可透明)：${activeOaths} 項進行中奉獻契約`,
        `• 美 (Beauty / 可感知)：活躍任務佇列 ${activeQuests} 項`,
        `• 信 (Trust / 不可篡改)：${hasMerkle ? `已封印 SHA-256 (${latestTruthHash?.slice(0, 12)}…)` : '尚未執行 Merkle 真相鎖封印'}`,
        `• 通 (Transferful / 可追蹤)：${token ? '雲端雙向同步啟用' : '離線優先模式（IndexedDB Outbox 待命）'}`,
      ].join('\n'),
    };
  }

  let cloudStatus = '本地離線核心（未登入雲端 JWT）';
  let mode: 'cloud-worker' | 'local-kernel' = 'local-kernel';
  let liveModules: string[] | null = null;

  if (token && typeof fetch === 'function') {
    try {
      const endpoint = sub === 'modules' ? '/api/junaikey/modules' : '/api/junaikey/health';
      const res = await fetch(`${API_BASE}${endpoint}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        mode = 'cloud-worker';
        cloudStatus = 'Cloudflare Edge Worker 在線已連線';
        if (sub === 'modules') {
          const json = (await res.json()) as {
            modules?: Array<{ id?: string; name?: string; healthy?: boolean }>;
          };
          if (Array.isArray(json.modules) && json.modules.length > 0) {
            liveModules = json.modules.map(
              (m, i) => `${i + 1}. ${m.name ?? m.id ?? 'module'} (${m.healthy !== false ? 'healthy' : 'degraded'})`
            );
          }
        }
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
    sub === 'doctor'
      ? '🔑 JunAikey 萬能元鑰 · 系統健康診斷 (/junaikey doctor)'
      : sub === 'modules'
        ? '🔑 JunAikey 萬能元鑰 · 12 大模組清單 (/junaikey modules)'
        : '🔑 JunAikey 萬能元鑰 · 全系統覺醒狀態 (/junaikey)';

  const moduleLines = liveModules ?? JUNAIKEY_12_MODULES.slice(0, sub === 'modules' ? 12 : 6);
  const lines = [
    header,
    `• 執行後端：${cloudStatus}`,
    `• 冒險者狀態：Lv.${levelInfo.level}｜XP ${state.xp}｜待辦任務 ${pendingQuests}｜已收錄卡牌 ${ownedCards}/124`,
    `• 5T 協定狀態：Truth / Goodness / Beauty / Trust / Transferful 全閘門就緒`,
    `• 已掛載 12 大模組：`,
    ...moduleLines.map((m) => `  - ${m}`),
    sub === 'modules' ? '' : '  - （輸入 `/junaikey modules`、`/junaikey cost`、`/junaikey flow <目標>` 或 `/junaikey help`）',
  ].filter(Boolean);

  return {
    ok: true,
    mode,
    summaryText: lines.join('\n'),
  };
}
