import { useEffect } from 'react';
import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type { EntityType } from '../domain/registry';

// 前端公開設定：透過全域 window.__ESGGO_CONFIG__ 或環境注入
// 預設使用公開的 ANON/Publishable Key（只讀與訂閱 Realtime）
function getBrowserSupabaseConfig(): { url: string; anonKey: string } {
  const cfg = (typeof window !== 'undefined' && (window as any).__ESGGO_CONFIG__) || {};
  return {
    url: cfg.supabaseUrl ?? 'https://achguefnmctyfprajdsl.supabase.co',
    anonKey: cfg.supabaseAnonKey ?? '',
  };
}

let browserClient: SupabaseClient | null = null;

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (browserClient) return browserClient;
  const { url, anonKey } = getBrowserSupabaseConfig();
  if (!anonKey) return null;
  browserClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return browserClient;
}

export function useSupabaseRealtime(
  entityType: EntityType | 'ALL',
  onRemoteChange: () => void
): void {
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const channelName = `omniesggo_master:${entityType}`;

    const channel: RealtimeChannel = supabase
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
          onRemoteChange();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [entityType, onRemoteChange]);
}