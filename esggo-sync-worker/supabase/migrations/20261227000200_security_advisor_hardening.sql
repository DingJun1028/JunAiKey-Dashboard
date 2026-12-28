-- ============================================================================
-- APPLIED Migration (prod version 20261227035624): Supabase Security Advisors 函式權限與 search_path 收斂
-- 檔案位置: esggo-sync-worker/supabase/migrations/20261227000200_security_advisor_hardening.sql
--
-- ⚠️ 核准門警告：
--   狀態：已確認套用至 Supabase production（achguefnmctyfprajdsl，version: 20261227035624）。
--   來源：achguefnmctyfprajdsl (Omniesggo) get_advisors(security) 唯讀稽核結果。
--
-- 涵蓋項目（零資料異動、可逆）：
--   1. public.exec_sql(text)：固定 search_path = 'public'（保留 service_role 專用，避免動態 SQL 破壞既有呼叫）
--   2. public.touch_updated_at()：固定 search_path = '' 並收回 PUBLIC/anon/authenticated 執行權（Trigger 函式）
--   3. public.handle_new_organization() / public.handle_new_user()：收回 PUBLIC/anon/authenticated 執行權（Trigger 函式）
--   4. public.is_org_admin(uuid) / public.is_org_member(uuid)：收回 PUBLIC/anon 執行權（保留 authenticated 與 service_role 供 RLS 使用）
--
-- 未涵蓋項目（維持不動或人工處理）：
--   - extension_in_public (vector/pg_net/postgis)：搬移可能影響既有 vector(768) 欄位
--   - public.spatial_ref_sys：PostGIS 內建唯讀座標系表
--   - auth_leaked_password_protection：需於 Dashboard Auth → Password Security 手動開啟
--   - rls_enabled_no_policy (35 張大寫開頭表)：RLS 已啟用且預設全擋
-- ============================================================================

SET lock_timeout = '5s';
SET statement_timeout = '30s';

BEGIN;

-- 1. 固定 mutable search_path（消除 0011_function_search_path_mutable）
ALTER FUNCTION public.exec_sql(text) SET search_path = 'public';
ALTER FUNCTION public.touch_updated_at() SET search_path = '';

-- 2. 收回 Trigger 函式的 RPC 執行權（Trigger 仍可由 Postgres 內部觸發）
REVOKE EXECUTE ON FUNCTION public.touch_updated_at() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.touch_updated_at() TO service_role;

REVOKE EXECUTE ON FUNCTION public.handle_new_organization() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_organization() TO service_role;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

-- 3. 收回 RLS 輔助函式的 anon 執行權（保留 authenticated 與 service_role）
REVOKE EXECUTE ON FUNCTION public.is_org_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_org_admin(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_org_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_org_member(uuid) TO authenticated, service_role;

COMMIT;

-- ============================================================================
-- 回滾指引（僅於異常時經核准後手動執行）：
--   GRANT EXECUTE ON FUNCTION public.touch_updated_at() TO anon, authenticated;
--   GRANT EXECUTE ON FUNCTION public.handle_new_organization() TO anon, authenticated;
--   GRANT EXECUTE ON FUNCTION public.handle_new_user() TO anon, authenticated;
--   GRANT EXECUTE ON FUNCTION public.is_org_admin(uuid) TO anon;
--   GRANT EXECUTE ON FUNCTION public.is_org_member(uuid) TO anon;
--   ALTER FUNCTION public.exec_sql(text) RESET search_path;
--   ALTER FUNCTION public.touch_updated_at() RESET search_path;
-- ============================================================================
