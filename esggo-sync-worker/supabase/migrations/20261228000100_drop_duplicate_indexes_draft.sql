-- =============================================================================
-- APPLIED Migration (prod version 20261228011347): 20261228000100_drop_duplicate_indexes_draft.sql
-- 狀態：已確認套用至 Supabase production（achguefnmctyfprajdsl，version: 20261228011347）。
--
-- 來源：Supabase Performance Advisors (achguefnmctyfprajdsl)
--       duplicate_index (count=6) 唯讀診斷結果。
--
-- 目的：移除 6 組完全重複的索引中多餘的一份（每組保留一份命名一致之索引），
--       降低寫入放大與維護成本；零資料異動、零 schema 行為變更。
--
-- ⚠️ 不納入本草案之其他 Advisor 項目（避免誤傷擴充套件或既有 RPC）：
--   - public.spatial_ref_sys (rls_disabled_in_public): PostGIS 系統表。
--   - vector / pg_net / postgis (extension_in_public): 移動 schema 可能破壞既有 RPC 參照。
--   - public.st_estimatedextent(...) (SECURITY DEFINER): PostGIS 內建函式。
--   - public.is_org_admin / is_org_member: RLS 政策需由 authenticated 呼叫。
--   - auth_leaked_password_protection: 須於 Dashboard > Auth > Providers 手動開啟。
-- =============================================================================

SET lock_timeout = '5s';
SET statement_timeout = '30s';

BEGIN;

-- 1. public.oesg_audit_verdicts: 保留 idx_oesg_audit_verdicts_org_period / idx_oesg_audit_verdicts_report
DROP INDEX IF EXISTS public.oesg_audit_verdicts_org_period_idx;
DROP INDEX IF EXISTS public.oesg_audit_verdicts_report_idx;

-- 2. public.oesg_dao_actions: 保留 oesg_dao_actions_lot_idx / oesg_dao_actions_org_idx
DROP INDEX IF EXISTS public.oesg_dao_actions_lot_uuid_idx;
DROP INDEX IF EXISTS public.oesg_dao_actions_org_id_idx;

-- 3. public.oesg_pulse_ticks: 保留 idx_oesg_pulse_ticks_org_period
DROP INDEX IF EXISTS public.oesg_pulse_ticks_org_period_idx;

-- 4. public.oesg_reports: 保留 idx_oesg_reports_org_period
DROP INDEX IF EXISTS public.oesg_reports_org_period_idx;

COMMIT;

-- 註：若日後欲於非尖峰時段無鎖執行，可改為於 transaction 外逐筆執行 DROP INDEX CONCURRENTLY。
