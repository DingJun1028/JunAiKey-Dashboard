-- ============================================================================
-- APPLIED Migration (prod version 20261227044948): Storage RLS InitPlan 效能與角色收斂
-- 檔案位置: esggo-sync-worker/supabase/migrations/20261227000400_storage_rls_initplan_perf.sql
--
-- ⚠️ 核准門警告：
--   狀態：已確認套用至 Supabase production（achguefnmctyfprajdsl，version: 20261227044948）。
--   來源：achguefnmctyfprajdsl (Omniesggo) storage.objects 唯讀稽核
--   （20261227000300_storage_rls_hardening.sql 套用後，4 個 bucket 目前皆為 0 筆物件）。
--
-- 優化內容（可逆、零資料異動）：
--   1. esg-files（private）：
--      - 4 條政策（select/insert/update/delete）由 TO public 收斂為 TO authenticated，
--        並將裸 (auth.uid())::text 改寫為 (SELECT auth.uid())::text（InitPlan 每查詢僅求值一次）。
--   2. note-attachments（public read）：
--      - insert / delete 由 TO public 收斂為 TO authenticated，並改用 (SELECT auth.uid())::text。
--      - note_attachments_storage_select 維持不動（bucket 為 public: true）。
--   3. omni-citadel-vault（private）：
--      - select / insert / delete 將裸 (auth.uid())::text 改寫為 (SELECT auth.uid())::text
--        （update 政策已由 20261227000300 完成優化）。
-- ============================================================================

SET lock_timeout = '5s';
SET statement_timeout = '30s';

BEGIN;

-- 1. esg-files: TO authenticated + (SELECT auth.uid())::text
DROP POLICY IF EXISTS "esg_files_select" ON storage.objects;
DROP POLICY IF EXISTS "esg_files_insert" ON storage.objects;
DROP POLICY IF EXISTS "esg_files_update" ON storage.objects;
DROP POLICY IF EXISTS "esg_files_delete" ON storage.objects;

CREATE POLICY "esg_files_select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'esg-files'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

CREATE POLICY "esg_files_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'esg-files'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

CREATE POLICY "esg_files_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'esg-files'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'esg-files'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

CREATE POLICY "esg_files_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'esg-files'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

-- 2. note-attachments: 寫入/刪除收斂為 TO authenticated + (SELECT auth.uid())::text
DROP POLICY IF EXISTS "note_attachments_storage_insert" ON storage.objects;
DROP POLICY IF EXISTS "note_attachments_storage_delete" ON storage.objects;

CREATE POLICY "note_attachments_storage_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'note-attachments'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

CREATE POLICY "note_attachments_storage_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'note-attachments'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

-- 3. omni-citadel-vault: 補齊 select/insert/delete 的 (SELECT auth.uid())::text
DROP POLICY IF EXISTS "omni_vault_select_own" ON storage.objects;
DROP POLICY IF EXISTS "omni_vault_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "omni_vault_delete_own" ON storage.objects;

CREATE POLICY "omni_vault_select_own"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'omni-citadel-vault'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

CREATE POLICY "omni_vault_insert_own"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'omni-citadel-vault'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

CREATE POLICY "omni_vault_delete_own"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'omni-citadel-vault'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

COMMIT;

-- ============================================================================
-- 回滾指引（僅於異常時經核准後手動執行）：
--   DROP POLICY IF EXISTS "esg_files_select" ON storage.objects;
--   CREATE POLICY "esg_files_select" ON storage.objects FOR SELECT TO public
--     USING (bucket_id = 'esg-files' AND (storage.foldername(name))[1] = (auth.uid())::text);
--   DROP POLICY IF EXISTS "esg_files_insert" ON storage.objects;
--   CREATE POLICY "esg_files_insert" ON storage.objects FOR INSERT TO public
--     WITH CHECK (bucket_id = 'esg-files' AND (storage.foldername(name))[1] = (auth.uid())::text);
--   DROP POLICY IF EXISTS "esg_files_update" ON storage.objects;
--   CREATE POLICY "esg_files_update" ON storage.objects FOR UPDATE TO public
--     USING (bucket_id = 'esg-files' AND (storage.foldername(name))[1] = (auth.uid())::text)
--     WITH CHECK (bucket_id = 'esg-files' AND (storage.foldername(name))[1] = (auth.uid())::text);
--   DROP POLICY IF EXISTS "esg_files_delete" ON storage.objects;
--   CREATE POLICY "esg_files_delete" ON storage.objects FOR DELETE TO public
--     USING (bucket_id = 'esg-files' AND (storage.foldername(name))[1] = (auth.uid())::text);
--   DROP POLICY IF EXISTS "note_attachments_storage_insert" ON storage.objects;
--   CREATE POLICY "note_attachments_storage_insert" ON storage.objects FOR INSERT TO public
--     WITH CHECK (bucket_id = 'note-attachments' AND (storage.foldername(name))[1] = (auth.uid())::text);
--   DROP POLICY IF EXISTS "note_attachments_storage_delete" ON storage.objects;
--   CREATE POLICY "note_attachments_storage_delete" ON storage.objects FOR DELETE TO public
--     USING (bucket_id = 'note-attachments' AND (storage.foldername(name))[1] = (auth.uid())::text);
--   DROP POLICY IF EXISTS "omni_vault_select_own" ON storage.objects;
--   CREATE POLICY "omni_vault_select_own" ON storage.objects FOR SELECT TO authenticated
--     USING (bucket_id = 'omni-citadel-vault' AND (storage.foldername(name))[1] = (auth.uid())::text);
--   DROP POLICY IF EXISTS "omni_vault_insert_own" ON storage.objects;
--   CREATE POLICY "omni_vault_insert_own" ON storage.objects FOR INSERT TO authenticated
--     WITH CHECK (bucket_id = 'omni-citadel-vault' AND (storage.foldername(name))[1] = (auth.uid())::text);
--   DROP POLICY IF EXISTS "omni_vault_delete_own" ON storage.objects;
--   CREATE POLICY "omni_vault_delete_own" ON storage.objects FOR DELETE TO authenticated
--     USING (bucket_id = 'omni-citadel-vault' AND (storage.foldername(name))[1] = (auth.uid())::text);
-- ============================================================================
