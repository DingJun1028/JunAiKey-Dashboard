-- =============================================================================
-- DRAFT Migration (尚未套用至正式環境): 20261228000300_move_postgis_to_extensions.sql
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
  v_col_count integer;
  v_dep_ext_count integer;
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

  RAISE NOTICE 'Successfully moved postgis from % to extensions schema.', v_schema;
END
$migration$;

-- 未來新建資料庫／分支之預防寫法：
-- CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;
