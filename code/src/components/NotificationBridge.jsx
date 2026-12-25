import React, { useEffect, useState } from 'react';
import { auth, getSupabase } from '../backend/index.js';
import { subscribeNotifications } from '../lib/realtimeNotifications.js';
import { loadSettings, subscribeSettings } from '../settings.js';
import { useToast } from './Toast.jsx';

const TOAST_TYPES = { error: 'error', warning: 'warning', success: 'success' };

// 白名單式通知監聽：只在「設定 → 通知」開啟且已登入時訂閱 Realtime，
// 收到通知（notifications 表新增）即彈出應用內提示；關閉開關立即取消訂閱。
export default function NotificationBridge() {
  const toast = useToast();
  const [enabled, setEnabled] = useState(false);
  const [userId, setUserId] = useState(() => auth.getCurrentUser()?.id || null);

  useEffect(() => {
    let alive = true;
    loadSettings().then(s => { if (alive) setEnabled(Boolean(s.notifications)); });
    const offSettings = subscribeSettings(s => setEnabled(Boolean(s.notifications)));
    const offAuth = auth.onAuthChange(u => setUserId(u?.id || null));
    return () => {
      alive = false;
      offSettings();
      offAuth?.();
    };
  }, []);

  useEffect(() => {
    if (!enabled || !userId) return undefined;
    let supabase;
    try {
      supabase = getSupabase();
    } catch (e) {
      return undefined;
    }
    if (!supabase) return undefined;
    return subscribeNotifications(supabase, userId, (n) => {
      const title = n?.title || '系統通知';
      const body = n?.body ? `：${n.body}` : '';
      toast(`${title}${body}`, TOAST_TYPES[n?.kind] || 'info', 5000);
    });
  }, [enabled, userId, toast]);

  return null;
}
