-- ============================================================================
-- APPLIED Migration (prod version 20261227032803): omniesggo_master user_id 欄位、owner RLS 與 RPC 對齊
-- 檔案位置: esggo-sync-worker/supabase/migrations/20261227000100_omniesggo_master_user_id_rls.sql
--
-- ⚠️ 核准門警告：
--   狀態：已確認套用至 Supabase production（achguefnmctyfprajdsl，version: 20261227032803）。
--   套用前請先確認：
--     1. 已完成 production 備份／PITR 檢查點。
--     2. 盤點既有 user_id IS NULL 資料列（目前已知約 4 筆），決定回填至指定
--        auth.users.id 或維持 NULL（owner RLS 下 NULL 列僅 service_role 可見）。
--     3. 已確認前端/Worker 寫入端皆已帶入 user_id（參見 PR #14 userId 前綴隔離）。
--     4. 如需使用 Supabase CLI v3 套用，須由人類核准後再加 `--remote --yes`。
-- ============================================================================

SET lock_timeout = '5s';
SET statement_timeout = '30s';

BEGIN;

-- 1. 新增 nullable user_id（避免阻斷既有 NULL 資料列；完成回填後再另案評估 NOT NULL）
ALTER TABLE public.omniesggo_master
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- 2. 外鍵索引與常見 owner 查詢複合索引（加速 RLS 篩選與 CASCADE 刪除）
CREATE INDEX IF NOT EXISTS idx_omniesggo_master_user_id
  ON public.omniesggo_master (user_id);

CREATE INDEX IF NOT EXISTS idx_omniesggo_master_user_entity_ts
  ON public.omniesggo_master (user_id, entity_type, timestamp DESC);

-- 3. 啟用並強化 owner-only RLS（auth.uid() 以 SELECT 包覆，避免逐列重算）
ALTER TABLE public.omniesggo_master ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read on omniesggo_master" ON public.omniesggo_master;
DROP POLICY IF EXISTS "Allow owner read on omniesggo_master" ON public.omniesggo_master;
DROP POLICY IF EXISTS "Allow owner insert on omniesggo_master" ON public.omniesggo_master;
DROP POLICY IF EXISTS "Allow owner update on omniesggo_master" ON public.omniesggo_master;
DROP POLICY IF EXISTS "Allow owner delete on omniesggo_master" ON public.omniesggo_master;

CREATE POLICY "Allow owner read on omniesggo_master"
  ON public.omniesggo_master
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Allow owner insert on omniesggo_master"
  ON public.omniesggo_master
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "Allow owner update on omniesggo_master"
  ON public.omniesggo_master
  FOR UPDATE
  TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "Allow owner delete on omniesggo_master"
  ON public.omniesggo_master
  FOR DELETE
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Allow service_role full access on omniesggo_master" ON public.omniesggo_master;
CREATE POLICY "Allow service_role full access on omniesggo_master"
  ON public.omniesggo_master
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 4. 語意搜尋 RPC 對齊 owner 隔離（SECURITY INVOKER，保留 RLS 邊界）
CREATE OR REPLACE FUNCTION public.match_omniesggo_entities(
  query_embedding vector(768),
  match_threshold float DEFAULT 0.75,
  match_count int DEFAULT 5,
  filter_entity_type text DEFAULT NULL
)
RETURNS TABLE (
  id text,
  entity_type text,
  meta jsonb,
  similarity float
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, extensions
AS $$
  SELECT
    m.id,
    m.entity_type,
    m.meta,
    1 - (m.embedding <=> query_embedding) AS similarity
  FROM public.omniesggo_master m
  WHERE m.embedding IS NOT NULL
    AND m.user_id = (SELECT auth.uid())
    AND (filter_entity_type IS NULL OR m.entity_type = filter_entity_type)
    AND 1 - (m.embedding <=> query_embedding) >= match_threshold
  ORDER BY m.embedding <=> query_embedding
  LIMIT match_count;
$$;

REVOKE ALL ON FUNCTION public.match_omniesggo_entities(vector, float, int, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.match_omniesggo_entities(vector, float, int, text) TO authenticated, service_role;

-- 5. 原子 upsert RPC 支援選用 p_user_id（僅 service_role 可呼叫；防止跨 user_id 覆寫）
--    先移除舊 5 參數簽章避免 Postgres overload 呼叫歧義
DROP FUNCTION IF EXISTS public.upsert_omniesggo_if_newer(text, text, jsonb, bigint, jsonb);
CREATE OR REPLACE FUNCTION public.upsert_omniesggo_if_newer(
  p_id text,
  p_entity_type text,
  p_origin jsonb,
  p_timestamp bigint,
  p_meta jsonb,
  p_user_id uuid DEFAULT NULL
) RETURNS text
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.omniesggo_master (id, entity_type, origin, timestamp, meta, user_id, updated_at)
  VALUES (p_id, p_entity_type, p_origin, p_timestamp, p_meta, p_user_id, pg_catalog.now())
  ON CONFLICT (id) DO UPDATE SET
    entity_type = EXCLUDED.entity_type,
    origin = EXCLUDED.origin,
    timestamp = EXCLUDED.timestamp,
    meta = EXCLUDED.meta,
    user_id = COALESCE(EXCLUDED.user_id, public.omniesggo_master.user_id),
    updated_at = pg_catalog.now()
  WHERE public.omniesggo_master.timestamp <= EXCLUDED.timestamp
    AND (
      public.omniesggo_master.user_id IS NULL
      OR EXCLUDED.user_id IS NULL
      OR public.omniesggo_master.user_id = EXCLUDED.user_id
    );

  IF NOT FOUND THEN
    RETURN 'CONFLICT';
  END IF;

  RETURN 'OK';
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_omniesggo_if_newer(text, text, jsonb, bigint, jsonb, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_omniesggo_if_newer(text, text, jsonb, bigint, jsonb, uuid) TO service_role;

-- 6. 修正 get_omni_cloud_stats() 對齊 user_id 與呼叫者身分（SECURITY INVOKER）
CREATE OR REPLACE FUNCTION public.get_omni_cloud_stats()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN (SELECT auth.uid()) IS NULL THEN
      pg_catalog.jsonb_build_object('authenticated', false)
    ELSE
      pg_catalog.jsonb_build_object(
        'authenticated', true,
        'total_entities', (
          SELECT pg_catalog.count(*)
          FROM public.omniesggo_master
          WHERE user_id = (SELECT auth.uid())
        ),
        'by_type', COALESCE((
          SELECT pg_catalog.jsonb_object_agg(entity_type, cnt)
          FROM (
            SELECT entity_type, pg_catalog.count(*) AS cnt
            FROM public.omniesggo_master
            WHERE user_id = (SELECT auth.uid())
            GROUP BY entity_type
          ) t
        ), '{}'::jsonb)
      )
  END;
$$;

REVOKE ALL ON FUNCTION public.get_omni_cloud_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_omni_cloud_stats() TO authenticated, service_role;

COMMIT;

-- ============================================================================
-- 回滾指引（僅於異常時經核准後手動執行）：
--   DROP POLICY IF EXISTS "Allow owner read on omniesggo_master" ON public.omniesggo_master;
--   DROP POLICY IF EXISTS "Allow owner insert on omniesggo_master" ON public.omniesggo_master;
--   DROP POLICY IF EXISTS "Allow owner update on omniesggo_master" ON public.omniesggo_master;
--   DROP POLICY IF EXISTS "Allow owner delete on omniesggo_master" ON public.omniesggo_master;
--   CREATE POLICY "Allow authenticated read on omniesggo_master"
--     ON public.omniesggo_master FOR SELECT TO authenticated USING (true);
--   DROP INDEX IF EXISTS public.idx_omniesggo_master_user_entity_ts;
--   DROP INDEX IF EXISTS public.idx_omniesggo_master_user_id;
--   -- 注意：保留 user_id 欄避免資料遺失；確定無需保留才另案執行 ALTER TABLE ... DROP COLUMN user_id;
-- ============================================================================
