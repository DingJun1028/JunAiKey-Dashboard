import type { RealtimeChannel, Session, User } from '@supabase/supabase-js';
import { getBrowserSupabaseConfig, getSupabaseBrowserClient } from './useSupabaseRealtime';

export interface OmniCloudStats {
  authenticated: boolean;
  hasSnapshot?: boolean;
  heroLevel?: number;
  totalXp?: number;
  completedQuests?: number;
  starNodesUnlocked?: number;
  lastDevice?: string;
  snapshotUpdatedAt?: string | null;
  brainFragmentsCount?: number;
  masterRecordsCount?: number;
  vaultFilesCount?: number;
}

export interface OmniCloudSnapshotRow {
  user_id: string;
  state_json: Record<string, unknown>;
  hero_level: number;
  total_xp: number;
  completed_quests: number;
  star_nodes_unlocked: number;
  schema_version: number;
  device_label: string;
  updated_at: string;
}

export interface OmniBrainFragmentResult {
  id: string;
  local_note_id: string;
  title: string;
  content: string;
  tags: string[];
  source_url: string | null;
  star_seal: string | null;
  updated_at: string;
  rank?: number;
}

export interface VaultFileItem {
  name: string;
  path: string;
  size: number;
  updatedAt: string;
  contentType: string;
}

export interface EdgeHealthResult {
  ok: boolean;
  service?: string;
  tier?: string;
  runtime?: string;
  features?: string[];
  timestamp?: string;
  latencyMs?: number;
  error?: string;
}

export interface EdgeAiDigestResult {
  ok: boolean;
  digest?: {
    title: string;
    summary: string;
    omniTags: string[];
    starSeal: 'STR' | 'VIT' | 'INT' | 'WIS' | 'LUK';
    actionQuest: string;
  };
  savedId?: string | null;
  saved?: boolean;
  saveError?: string;
  error?: string;
  message?: string;
}

export interface EdgeWeeklyReportResult {
  ok: boolean;
  date?: string;
  markdown?: string;
  warnings?: string[];
  stats?: {
    heroLevel: number;
    totalXp: number;
    completedQuests: number;
    starNodesUnlocked: number;
    brainFragments: number;
    masterRecords: number;
  };
  error?: string;
  message?: string;
}

const VAULT_BUCKET = 'omni-citadel-vault';
const DEVICE_ID_KEY = 'omnicitadel_device_id_v1';
const AUTO_SYNC_KEY = 'omnicitadel_supabase_autosync_v1';

export function getDeviceLabel(): string {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
      const kind = /iPhone|iPad|Mobile|Android/i.test(ua) ? 'Mobile' : 'Desktop';
      id = `${kind}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return 'Web-Device';
  }
}

export function getCloudAutoSyncEnabled(): boolean {
  try {
    const raw = localStorage.getItem(AUTO_SYNC_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

export function setCloudAutoSyncEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(AUTO_SYNC_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

/** 將 Supabase Auth JWT 同步給 Cloudflare Sync Worker 與前端所有客戶端（一份登入全站共用） */
export function mirrorSessionTokenToWorkbench(session: Session | null): void {
  try {
    if (session?.access_token) {
      localStorage.setItem('esggo_jwt', session.access_token);
      localStorage.setItem('esggo_auth_token', session.access_token);
    } else {
      localStorage.removeItem('esggo_jwt');
      localStorage.removeItem('esggo_auth_token');
    }
  } catch {
    // ignore
  }
}

export async function getCurrentCloudSession(): Promise<{ session: Session | null; user: User | null }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { session: null, user: null };
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session) mirrorSessionTokenToWorkbench(data.session);
    return { session: data.session ?? null, user: data.session?.user ?? null };
  } catch {
    return { session: null, user: null };
  }
}

export function subscribeAuthState(
  onChange: (session: Session | null, user: User | null) => void
): () => void {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    mirrorSessionTokenToWorkbench(session);
    onChange(session ?? null, session?.user ?? null);
  });
  return () => {
    data.subscription.unsubscribe();
  };
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<{ ok: boolean; user?: User; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { ok: false, error: 'Supabase 未設定' };
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) return { ok: false, error: error.message };
  if (data.session) mirrorSessionTokenToWorkbench(data.session);
  return { ok: true, user: data.user ?? undefined };
}

export async function signUpWithEmailPassword(
  email: string,
  password: string
): Promise<{ ok: boolean; needsConfirm?: boolean; user?: User; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { ok: false, error: 'Supabase 未設定' };
  const redirectTo = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : undefined;
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: redirectTo ? { emailRedirectTo: redirectTo } : undefined,
  });
  if (error) return { ok: false, error: error.message };
  if (data.session) mirrorSessionTokenToWorkbench(data.session);
  return { ok: true, needsConfirm: !data.session, user: data.user ?? undefined };
}

export async function sendMagicLinkOtp(email: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { ok: false, error: 'Supabase 未設定' };
  const redirectTo = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : undefined;
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: redirectTo ? { emailRedirectTo: redirectTo } : undefined,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signInAsGuestAnonymous(): Promise<{ ok: boolean; user?: User; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { ok: false, error: 'Supabase 未設定' };
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) return { ok: false, error: error.message };
  if (data.session) mirrorSessionTokenToWorkbench(data.session);
  return { ok: true, user: data.user ?? undefined };
}

export async function signOutCloud(): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
    localStorage.removeItem('esggo_jwt');
    localStorage.removeItem('esggo_auth_token');
  } catch {
    // ignore
  }
}

/** 1) Postgres + RLS：上傳 OmniCitadel RPG 全域快照 */
export async function pushCitadelSnapshot(
  userId: string,
  stateJson: Record<string, unknown>,
  meta: { heroLevel: number; totalXp: number; completedQuests: number; starNodesUnlocked: number }
): Promise<{ ok: boolean; updatedAt?: string; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { ok: false, error: 'Supabase 未設定' };
  const nowIso = new Date().toISOString();
  const { error } = await supabase.from('omni_citadel_snapshots').upsert(
    {
      user_id: userId,
      state_json: stateJson,
      hero_level: meta.heroLevel,
      total_xp: meta.totalXp,
      completed_quests: meta.completedQuests,
      star_nodes_unlocked: meta.starNodesUnlocked,
      schema_version: 1,
      device_label: getDeviceLabel(),
      updated_at: nowIso,
    },
    { onConflict: 'user_id' }
  );
  if (error) return { ok: false, error: error.message };
  return { ok: true, updatedAt: nowIso };
}

/** 1b) Postgres + RLS：拉取最新雲端 RPG 快照 */
export async function pullCitadelSnapshot(
  userId: string
): Promise<{ ok: boolean; row?: OmniCloudSnapshotRow | null; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { ok: false, error: 'Supabase 未設定' };
  const { data, error } = await supabase
    .from('omni_citadel_snapshots')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) return { ok: false, error: error.message };
  return { ok: true, row: (data as OmniCloudSnapshotRow | null) ?? null };
}

/** 2) 萬能智庫 OmniBrain：同步本地知識片段至 Postgres（含 FTS + pgvector 就緒） */
export async function syncOmniNotesToCloud(
  userId: string,
  notes: Array<{
    id: string;
    title: string;
    content: string;
    tags?: string[];
    sourceUrl?: string;
    starSeal?: string;
  }>
): Promise<{ ok: boolean; count: number; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { ok: false, count: 0, error: 'Supabase 未設定' };
  if (notes.length === 0) return { ok: true, count: 0 };
  const nowIso = new Date().toISOString();
  const rows = notes.slice(0, 100).map((n) => ({
    user_id: userId,
    local_note_id: n.id,
    title: n.title.slice(0, 160),
    content: n.content.slice(0, 8000),
    tags: (n.tags ?? []).slice(0, 12),
    source_url: n.sourceUrl ?? null,
    star_seal: n.starSeal ?? 'INT',
    updated_at: nowIso,
  }));
  const { error } = await supabase
    .from('omni_brain_fragments')
    .upsert(rows, { onConflict: 'user_id,local_note_id' });
  if (error) return { ok: false, count: 0, error: error.message };
  return { ok: true, count: rows.length };
}

/** 2b) 萬能智庫雲端全文檢索 RPC（search_omni_brain） */
export async function searchOmniBrainCloud(
  query: string,
  tag?: string,
  limit = 20
): Promise<{ ok: boolean; items: OmniBrainFragmentResult[]; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { ok: false, items: [], error: 'Supabase 未設定' };
  const { data, error } = await supabase.rpc('search_omni_brain', {
    p_query: query.trim(),
    p_tag: tag?.trim() || null,
    p_limit: limit,
  });
  if (error) return { ok: false, items: [], error: error.message };
  return { ok: true, items: (data as OmniBrainFragmentResult[]) ?? [] };
}

/** 3) 個人免費層即時遙測 RPC（get_omni_cloud_stats） */
export async function fetchOmniCloudStats(): Promise<{ ok: boolean; stats?: OmniCloudStats; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { ok: false, error: 'Supabase 未設定' };
  const { data, error } = await supabase.rpc('get_omni_cloud_stats');
  if (error) return { ok: false, error: error.message };
  return { ok: true, stats: (data as OmniCloudStats) ?? { authenticated: false } };
}

/** 4) Supabase Storage（1GB 免費層私有保險庫）：備份 JSON、上傳附件、列表、簽章預覽、還原與刪除 */
export async function uploadVaultJsonBackup(
  userId: string,
  stateJson: Record<string, unknown>
): Promise<{ ok: boolean; path?: string; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { ok: false, error: 'Supabase 未設定' };
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const path = `${userId}/backups/citadel-${stamp}.json`;
  const blob = new Blob([JSON.stringify(stateJson, null, 2)], { type: 'application/json' });
  const { error } = await supabase.storage.from(VAULT_BUCKET).upload(path, blob, {
    contentType: 'application/json',
    upsert: true,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, path };
}

export async function uploadVaultAttachment(
  userId: string,
  file: File
): Promise<{ ok: boolean; path?: string; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { ok: false, error: 'Supabase 未設定' };
  if (file.size > 5 * 1024 * 1024) {
    return { ok: false, error: '免費層單檔上限為 5 MB' };
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64) || 'attachment.bin';
  const path = `${userId}/attachments/${Date.now()}-${safeName}`;
  const { error } = await supabase.storage.from(VAULT_BUCKET).upload(path, file, {
    contentType: file.type || 'application/octet-stream',
    upsert: false,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, path };
}

export async function listVaultFiles(userId: string): Promise<{ ok: boolean; files: VaultFileItem[]; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { ok: false, files: [], error: 'Supabase 未設定' };
  const folders = ['backups', 'attachments'] as const;
  const collected: VaultFileItem[] = [];
  for (const folder of folders) {
    const { data, error } = await supabase.storage
      .from(VAULT_BUCKET)
      .list(`${userId}/${folder}`, { limit: 25, sortBy: { column: 'updated_at', order: 'desc' } });
    if (error) continue;
    for (const item of data ?? []) {
      if (!item.name || item.name === '.emptyFolderPlaceholder') continue;
      const meta = (item.metadata ?? {}) as { size?: number; mimetype?: string };
      collected.push({
        name: `${folder}/${item.name}`,
        path: `${userId}/${folder}/${item.name}`,
        size: Number(meta.size ?? 0),
        updatedAt: item.updated_at ?? item.created_at ?? '',
        contentType: String(meta.mimetype ?? 'application/octet-stream'),
      });
    }
  }
  collected.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  return { ok: true, files: collected };
}

export async function downloadVaultJson(
  path: string
): Promise<{ ok: boolean; json?: Record<string, unknown>; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { ok: false, error: 'Supabase 未設定' };
  const { data, error } = await supabase.storage.from(VAULT_BUCKET).download(path);
  if (error || !data) return { ok: false, error: error?.message ?? '下載失敗' };
  try {
    const text = await data.text();
    return { ok: true, json: JSON.parse(text) as Record<string, unknown> };
  } catch {
    return { ok: false, error: '檔案不是合法的 JSON 備份' };
  }
}

export async function createVaultSignedUrl(path: string, expiresSec = 300): Promise<string | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from(VAULT_BUCKET).createSignedUrl(path, expiresSec);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export async function deleteVaultFile(path: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { ok: false, error: 'Supabase 未設定' };
  const { error } = await supabase.storage.from(VAULT_BUCKET).remove([path]);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** 5) Supabase Realtime：多裝置 Presence 在線共振 ＋ Postgres 存檔異動 ＋ Broadcast 脈衝 */
let presenceSeq = 0;

export function subscribeOmniCloudRealtime(params: {
  userId: string;
  onPresenceCount: (count: number, devices: string[]) => void;
  onRemoteSnapshot?: (row: OmniCloudSnapshotRow) => void;
  onBroadcastPulse?: (payload: { device: string; message: string; at: string }) => void;
}): {
  sendPulse: (message: string) => Promise<void>;
  unsubscribe: () => void;
} {
  const supabase = getSupabaseBrowserClient();
  const device = getDeviceLabel();
  if (!supabase) {
    return { sendPulse: async () => {}, unsubscribe: () => {} };
  }

  let presenceChannel: RealtimeChannel | null = null;
  let dbChannel: RealtimeChannel | null = null;

  try {
    // Presence + Broadcast 共用同一使用者專屬房間（即時感知手機＋桌機多裝置）
    presenceChannel = supabase.channel(`omni:presence:${params.userId}`, {
      config: { presence: { key: `${device}-${++presenceSeq}` } },
    });

    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        if (!presenceChannel) return;
        const state = presenceChannel.presenceState<{ device?: string }>();
        const devices: string[] = [];
        Object.values(state).forEach((entries) => {
          entries.forEach((entry) => {
            if (entry.device) devices.push(entry.device);
          });
        });
        params.onPresenceCount(Math.max(1, devices.length), devices);
      })
      .on('broadcast', { event: 'omni_pulse' }, (msg) => {
        const payload = msg.payload as { device?: string; message?: string; at?: string } | undefined;
        if (payload?.message && payload.device !== device && params.onBroadcastPulse) {
          params.onBroadcastPulse({
            device: payload.device ?? 'Remote',
            message: payload.message,
            at: payload.at ?? new Date().toISOString(),
          });
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED' && presenceChannel) {
          try {
            await presenceChannel.track({ device, online_at: new Date().toISOString() });
          } catch {
            // ignore
          }
        }
      });

    // Postgres Changes 監聽雲端 RPG 存檔更新（獨立序號避免重複訂閱衝突）
    if (params.onRemoteSnapshot) {
      dbChannel = supabase
        .channel(`omni:snap:${params.userId}:${++presenceSeq}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'omni_citadel_snapshots',
            filter: `user_id=eq.${params.userId}`,
          },
          (payload) => {
            const row = payload.new as OmniCloudSnapshotRow | undefined;
            if (row && row.device_label !== device && params.onRemoteSnapshot) {
              params.onRemoteSnapshot(row);
            }
          }
        )
        .subscribe();
    }
  } catch {
    // 任何 Realtime 錯誤皆不影響本地執行
  }

  return {
    sendPulse: async (message: string) => {
      if (!presenceChannel) return;
      try {
        await presenceChannel.send({
          type: 'broadcast',
          event: 'omni_pulse',
          payload: { device, message, at: new Date().toISOString() },
        });
      } catch {
        // ignore
      }
    },
    unsubscribe: () => {
      if (presenceChannel) void supabase.removeChannel(presenceChannel);
      if (dbChannel) void supabase.removeChannel(dbChannel);
    },
  };
}

/** 6) Supabase Edge Function（omni-cloud-hub）：公開 /health、JWT /ai-digest、JWT /weekly-report */
export async function pingOmniEdgeHub(): Promise<EdgeHealthResult> {
  const { url } = getBrowserSupabaseConfig();
  const started = performance.now();
  try {
    const res = await fetch(`${url}/functions/v1/omni-cloud-hub/health`, {
      method: 'GET',
      cache: 'no-store',
    });
    const latencyMs = Math.round(performance.now() - started);
    if (!res.ok) return { ok: false, latencyMs, error: `HTTP ${res.status}` };
    const data = (await res.json()) as EdgeHealthResult;
    return { ...data, ok: Boolean(data.ok), latencyMs };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export async function invokeEdgeAiDigest(params: {
  rawText: string;
  title?: string;
  sourceUrl?: string;
  saveToBrain?: boolean;
  localNoteId?: string;
}): Promise<EdgeAiDigestResult> {
  const { url, anonKey } = getBrowserSupabaseConfig();
  const { session } = await getCurrentCloudSession();
  if (!session?.access_token) {
    return { ok: false, error: 'UNAUTHORIZED', message: '請先登入 Supabase 雲端帳號' };
  }
  try {
    const res = await fetch(`${url}/functions/v1/omni-cloud-hub/ai-digest`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(params),
    });
    return (await res.json()) as EdgeAiDigestResult;
  } catch (err) {
    return { ok: false, error: 'NETWORK', message: err instanceof Error ? err.message : '連線失敗' };
  }
}

export async function invokeEdgeWeeklyReport(): Promise<EdgeWeeklyReportResult> {
  const { url, anonKey } = getBrowserSupabaseConfig();
  const { session } = await getCurrentCloudSession();
  if (!session?.access_token) {
    return { ok: false, error: 'UNAUTHORIZED', message: '請先登入 Supabase 雲端帳號' };
  }
  try {
    const res = await fetch(`${url}/functions/v1/omni-cloud-hub/weekly-report`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({}),
    });
    return (await res.json()) as EdgeWeeklyReportResult;
  } catch (err) {
    return { ok: false, error: 'NETWORK', message: err instanceof Error ? err.message : '連線失敗' };
  }
}
