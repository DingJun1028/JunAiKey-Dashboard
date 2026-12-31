-- =============================================================================
-- APPLIED Migration (prod version 20261228120634): 20261228000300_move_postgis_to_extensions.sql
-- 狀態：已確認套用至 Supabase production（achguefnmctyfprajdsl，version: 20261228120634）；
--      套用後 postgis 位於 extensions schema，spatial_ref_sys 位於 extensions。
-- 注意：以下內文保留草案時期之唯讀診斷紀錄（套用前狀態）。
--
-- 來源：Supabase Knowledge Base —
--       "Security Advisor flags spatial_ref_sys and other PostGIS objects in the public schema"
--
-- 2026-12-28 正式環境唯讀診斷結果（achguefnmctyfprajdsl）：
--   - postgis extversion = 3.3.7，目前位於 schema: public
--   - anon_can_write (public.spatial_ref_sys) = true（確實存在被竄改風險）
--   - public.spatial_ref_sys 列數 = 8500，n_tup_upd = 0，n_tup_del = 0
--   - edge_logs 中對 /spatial_ref_sys 的 POST/PATCH/PUT/DELETE 紀錄 = 0 筆
--   - 使用 PostGIS 型別的資料表欄位（geometry/geography/box2d/box3d/raster/topogeometry）= 0 筆
--   - 相依於 postgis 的其他擴充套件（postgis_raster/postgis_topology 等）= 0 筆
--   - 相依於 postgis 的使用者檢視表／物化檢視表／函式／觸發器／Database Webhooks = 0 筆
--   - extensions schema 已存在，且 postgres role search_path 已包含 extensions
--
-- 目的：依官方 Option 2 以單一交易安全移除 public.postgis 並重建於 extensions schema，
--       一次消除下列 Security Advisor 項目：
--         1. ERROR: rls_disabled_in_public (public.spatial_ref_sys)
--         2. WARN:  extension_in_public (postgis)
--         3. WARN:  anon_security_definer_function_executable (public.st_estimatedextent x3)
--         4. WARN:  authenticated_security_definer_function_executable (public.st_estimatedextent x3)
--
-- ⚠️ 不搬移 vector / pg_net：
--   - vector (0.8.2)：既有資料表使用 vector(768) 欄位，須另案評估相容性。
--   - pg_net (0.20.4)：獨立擴充套件，不屬本 PostGIS KB 範圍。
--
-- 套用後檢查與後續動作：
--   1. 重新執行 postgis schema 檢查，確認 postgis_schema = extensions。
--   2. 重新執行 Security Advisor，確認 spatial_ref_sys / postgis / st_estimatedextent 全數消失。
--   3. 若任何既有連線快取了 public.spatial_ref_sys（出現 relation "public.spatial_ref_sys" does not exist），
--      請至 Dashboard General settings 重啟專案或重設連線池。
-- =============================================================================

SET lock_timeout = '5s';
SET statement_timeout = '60s';

DO $migration$
DECLARE
  v_schema text;
  v_from_schema text;
  v_col_count integer;
  v_dep_ext_count integer;
  v_dep_direct_count integer;
  v_dep_obj_count integer;
  v_srs_count bigint;
BEGIN
  SELECT e.extnamespace::regnamespace::text
    INTO v_schema
  FROM pg_extension e
  WHERE e.extname = 'postgis';

  -- 若未安裝或已不在 public schema（例如已位於 extensions），則冪等略過
  IF v_schema IS NULL OR v_schema <> 'public' THEN
    RAISE NOTICE 'postgis is in schema % (not public); skipping.', coalesce(v_schema, '<none>');
    RETURN;
  END IF;

  v_from_schema := v_schema;

  -- 安全護欄 1：確認無任何使用者資料表欄位使用 PostGIS 型別
  SELECT count(*)
    INTO v_col_count
  FROM information_schema.columns
  WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
    AND udt_name IN ('geometry', 'geography', 'box2d', 'box3d', 'raster', 'topogeometry');

  IF v_col_count > 0 THEN
    RAISE EXCEPTION 'Aborting: found % column(s) using PostGIS types. Use Supabase Support (Option 1) instead.', v_col_count;
  END IF;

  -- 安全護欄 2：確認無其他擴充套件相依於 postgis
  SELECT count(*)
    INTO v_dep_ext_count
  FROM pg_depend d
  JOIN pg_extension e ON e.oid = d.objid
  WHERE d.classid = 'pg_extension'::regclass
    AND d.refobjid = (SELECT oid FROM pg_extension WHERE extname = 'postgis');

  IF v_dep_ext_count > 0 THEN
    RAISE EXCEPTION 'Aborting: found % extension(s) depending on postgis. Record and handle explicitly.', v_dep_ext_count;
  END IF;

  -- 安全護欄 2b：確認無非擴充套件物件直接相依於 postgis 擴充套件本身。
  -- 例如 ALTER FUNCTION ... DEPENDS ON EXTENSION postgis 會記錄 deptype = 'x'，
  -- 其 refobjid 為 pg_extension 而非任何擴充套件成員，故需單獨檢查。
  SELECT count(DISTINCT d.classid::regclass::text || ':' || d.objid)
    INTO v_dep_direct_count
  FROM pg_depend d
  WHERE d.refclassid = 'pg_extension'::regclass
    AND d.refobjid = (SELECT oid FROM pg_extension WHERE extname = 'postgis')
    AND d.deptype <> 'e'
    AND d.classid <> 'pg_extension'::regclass;

  IF v_dep_direct_count > 0 THEN
    RAISE EXCEPTION 'Aborting: found % non-extension object(s) with a direct dependency on postgis (e.g. DEPENDS ON EXTENSION).', v_dep_direct_count;
  END IF;

  -- 安全護欄 3：確認無 postgis 以外的物件（檢視表／函式／欄位等）相依於 postgis
  -- 先遞迴展開 postgis 成員與其真正內部實作物件（複合型別、檢視表規則等），
  -- 再只計算不屬於該集合的外部相依物件，避免把擴充套件自身物件誤判為外部相依。
  -- 自動相依（'a'）只展開已確認屬於擴充套件實作的物件：
  --   pg_amop／pg_amproc（運算子族成員）、toast 資料表的內部索引（pg_toast）、
  --   PostGIS 內建檢視表規則，以及 spatial_ref_sys 的內建約束（主鍵、srid 檢查）。
  -- 使用者建立的自動相依物件（例如 public.spatial_ref_sys 上的觸發器或額外約束）
  -- 不計入 owned，因此會被視為外部相依並中止遷移。
  WITH RECURSIVE ext AS (
    SELECT oid FROM pg_extension WHERE extname = 'postgis'
  ),
  owned(classid, objid) AS (
    SELECT m.classid, m.objid
    FROM pg_depend m
    JOIN ext
      ON m.refclassid = 'pg_extension'::regclass
     AND m.refobjid = ext.oid
     AND m.deptype = 'e'
    UNION
    SELECT d.classid, d.objid
    FROM pg_depend d
    JOIN owned o
      ON d.refclassid = o.classid
     AND d.refobjid = o.objid
    WHERE (
      d.deptype = 'i'
      OR (
        d.deptype = 'a'
        AND (
          d.classid IN ('pg_amop'::regclass, 'pg_amproc'::regclass)
          OR (
            d.classid = 'pg_constraint'::regclass
            AND EXISTS (
              SELECT 1
              FROM pg_constraint c
              JOIN pg_class r ON r.oid = c.conrelid
              WHERE c.oid = d.objid
                AND r.relname = 'spatial_ref_sys'
                AND c.conname IN ('spatial_ref_sys_pkey', 'spatial_ref_sys_srid_check')
            )
          )
          OR (
            d.classid = 'pg_rewrite'::regclass
            AND EXISTS (
              SELECT 1
              FROM pg_rewrite r
              JOIN pg_class v ON v.oid = r.ev_class
              WHERE r.oid = d.objid
                AND v.relname = 'geometry_columns'
                AND r.rulename IN (
                  'geometry_columns_insert',
                  'geometry_columns_update',
                  'geometry_columns_delete'
                )
            )
          )
          OR (
            d.classid = 'pg_class'::regclass
            AND EXISTS (
              SELECT 1
              FROM pg_class c
              JOIN pg_namespace n ON n.oid = c.relnamespace
              JOIN pg_class rc ON rc.oid = d.refobjid
              WHERE c.oid = d.objid
                AND c.relkind = 'i'
                AND n.nspname = 'pg_toast'
                AND rc.relkind = 't'
            )
          )
        )
      )
    )
      AND NOT (d.classid = o.classid AND d.objid = o.objid)
  )
  SELECT count(DISTINCT d.classid::regclass::text || ':' || d.objid)
    INTO v_dep_obj_count
  FROM pg_depend d
  JOIN owned o
    ON d.refclassid = o.classid
   AND d.refobjid = o.objid
  WHERE d.deptype IN ('n', 'a', 'i', 'x')
    AND d.classid <> 'pg_extension'::regclass
    AND NOT EXISTS (
      SELECT 1 FROM owned x
      WHERE x.classid = d.classid AND x.objid = d.objid
    );

  IF v_dep_obj_count > 0 THEN
    RAISE EXCEPTION 'Aborting: found % non-postgis object(s) depending on postgis. Drop or move them first.', v_dep_obj_count;
  END IF;

  -- 確保 extensions schema 存在
  CREATE SCHEMA IF NOT EXISTS extensions;

  -- 備份既有 spatial_ref_sys（保留自訂座標系，交易結束自動清除）
  CREATE TEMP TABLE spatial_ref_sys_backup ON COMMIT DROP AS
    SELECT * FROM public.spatial_ref_sys;

  -- 單一交易內移除並重建於 extensions schema（若任一步失敗將全數回滾）
  DROP EXTENSION postgis CASCADE;
  CREATE EXTENSION postgis WITH SCHEMA extensions;

  INSERT INTO extensions.spatial_ref_sys
  SELECT * FROM spatial_ref_sys_backup
  ON CONFLICT (srid) DO NOTHING;

  -- 套用後即時檢查：確認 postgis 與 spatial_ref_sys 已在 extensions schema，且資料列數未減少
  SELECT e.extnamespace::regnamespace::text
    INTO v_schema
  FROM pg_extension e
  WHERE e.extname = 'postgis';

  IF v_schema IS DISTINCT FROM 'extensions' THEN
    RAISE EXCEPTION 'Verification failed: postgis is in schema %, expected extensions.', coalesce(v_schema, '<none>');
  END IF;

  SELECT count(*) INTO v_srs_count FROM extensions.spatial_ref_sys;
  IF v_srs_count < (SELECT count(*) FROM spatial_ref_sys_backup) THEN
    RAISE EXCEPTION 'Verification failed: extensions.spatial_ref_sys has % row(s), fewer than backup.', v_srs_count;
  END IF;

  RAISE NOTICE 'Successfully moved postgis from % to extensions schema (spatial_ref_sys rows: %).', v_from_schema, v_srs_count;
END
$migration$;

-- 未來新建資料庫／分支之預防寫法：
-- CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;
