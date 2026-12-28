-- ============================================================================
-- APPLIED Migration (prod versions 20261227041747 / 20261227043300): Storage RLS 收斂（omniesggo-assets 與 omni-citadel-vault）
-- 檔案位置: esggo-sync-worker/supabase/migrations/20261227000300_storage_rls_hardening.sql
--
-- ⚠️ 核准門警告：
--   狀態：已確認套用至 Supabase production（achguefnmctyfprajdsl，versions: 20261227041747 / 20261227043300）。
--   來源：achguefnmctyfprajdsl (Omniesggo) storage.objects 唯讀稽核（4 個 bucket 目前皆為 0 筆物件）。
--
-- 修復內容（可逆、零資料異動）：
--   1. omniesggo-assets（private）：
--      - 移除過寬的 "Allow authenticated read on omniesggo-assets"（原僅檢查 bucket_id）
--      - 補齊依 (storage.foldername(name))[1] = (SELECT auth.uid())::text 隔離的
--        SELECT / INSERT / UPDATE（含 WITH CHECK）/ DELETE 政策（TO authenticated）
--   2. omni-citadel-vault（private）：
--      - 重建 omni_vault_update_own，補上缺少的 WITH CHECK，避免更新時竄改路徑前綴
-- ============================================================================

SET lock_timeout = '5s';
SET statement_timeout = '30s';

BEGIN;

-- 1. 收斂 omniesggo-assets 為 owner-scoped CRUD（對齊 esg-files 與 omni-citadel-vault）
DROP POLICY IF EXISTS "Allow authenticated read on omniesggo-assets" ON storage.objects;
DROP POLICY IF EXISTS "omniesggo_assets_select_own" ON storage.objects;
DROP POLICY IF EXISTS "omniesggo_assets_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "omniesggo_assets_update_own" ON storage.objects;
DROP POLICY IF EXISTS "omniesggo_assets_delete_own" ON storage.objects;

CREATE POLICY "omniesggo_assets_select_own"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'omniesggo-assets'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

CREATE POLICY "omniesggo_assets_insert_own"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'omniesggo-assets'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

CREATE POLICY "omniesggo_assets_update_own"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'omniesggo-assets'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'omniesggo-assets'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

CREATE POLICY "omniesggo_assets_delete_own"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'omniesggo-assets'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

-- 2. 補齊 omni-citadel-vault 的 UPDATE WITH CHECK（防止將物件移入他人目錄）
DROP POLICY IF EXISTS "omni_vault_update_own" ON storage.objects;

CREATE POLICY "omni_vault_update_own"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'omni-citadel-vault'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'omni-citadel-vault'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

COMMIT;

-- ============================================================================
-- 回滾指引（僅於異常時經核准後手動執行）：
--   DROP POLICY IF EXISTS "omniesggo_assets_select_own" ON storage.objects;
--   DROP POLICY IF EXISTS "omniesggo_assets_insert_own" ON storage.objects;
--   DROP POLICY IF EXISTS "omniesggo_assets_update_own" ON storage.objects;
--   DROP POLICY IF EXISTS "omniesggo_assets_delete_own" ON storage.objects;
--   CREATE POLICY "Allow authenticated read on omniesggo-assets"
--     ON storage.objects FOR SELECT TO authenticated
--     USING (bucket_id = 'omniesggo-assets');
--   DROP POLICY IF EXISTS "omni_vault_update_own" ON storage.objects;
--   CREATE POLICY "omni_vault_update_own"
--     ON storage.objects FOR UPDATE TO authenticated
--     USING (bucket_id = 'omni-citadel-vault' AND (storage.foldername(name))[1] = (auth.uid())::text);
-- ============================================================================
