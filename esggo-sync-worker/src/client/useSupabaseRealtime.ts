import { useEffect, useRef } from 'react';
import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type { EntityType } from '../domain/registry';

export const DEFAULT_SUPABASE_URL = 'https://achguefnmctyfprajdsl.supabase.co';
export const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_nIYbFTCysvbT1sPOOqf2tw_hhHmgC4g';

// 前端公開設定：透過全域 window.__ESGGO_CONFIG__ 或環境注入
// 採用啟用中的 Supabase Publishable Key（搭配嚴格 RLS、Auth、Realtime、Storage、Edge Functions）
export function getBrowserSupabaseConfig(): { url: string; anonKey: string } {
  const cfg = (typeof window !== 'undefined' && (window as any).__ESGGO_CONFIG__) || {};
  return {
    url: cfg.supabaseUrl || DEFAULT_SUPABASE_URL,
    anonKey: cfg.supabaseAnonKey || DEFAULT_SUPABASE_PUBLISHABLE_KEY,
  };
}

let browserClient: SupabaseClient | null = null;
let realtimeChannelSeq = 0;

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (browserClient) return browserClient;
  const { url, anonKey } = getBrowserSupabaseConfig();
  if (!anonKey) return null;
  browserClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'omnicitadel_supabase_auth_v1',
    },
  });
  return browserClient;
}

export function useSupabaseRealtime(
  entityType: EntityType | 'ALL',
  onRemoteChange: () => void
): void {
  const callbackRef = useRef(onRemoteChange);
  callbackRef.current = onRemoteChange;

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    // 每次掛載使用獨立序號，避免 StrictMode 雙重掛載或多組件訂閱同 entityType 時
    // 拿到已 subscribe() 的同實例 channel 導致 Supabase v2 拋出 postgres_changes 例外
    const channelName = `omniesggo_master:${entityType}:${++realtimeChannelSeq}`;
    let channel: RealtimeChannel | null = null;

    try {
      channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'omniesggo_master',
            ...(entityType !== 'ALL' ? { filter: `entity_type=eq.${entityType}` } : {}),
          },
          () => {
            callbackRef.current();
          }
        )
        .subscribe();
    } catch {
      // Realtime 連線異常不應中斷離線優先工作台 UI
      channel = null;
    }

    return () => {
      if (channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, [entityType]);
}